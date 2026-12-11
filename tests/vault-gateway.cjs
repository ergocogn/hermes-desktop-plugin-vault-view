const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')

const source = require('./plugin-source.cjs')()
  .replace(/^import .*$/gm, '').replace('export default {', 'globalThis.plugin = {')
const atom = value => ({ get: () => value })
const gateway = { sessionWire: 'canonical' }
const state = { focusedSessionId: atom('session-a'), connectionId: atom('source-a'), profile: atom('default'),
  focusedSessionOwner: atom({ connectionId: 'source-a', profile: 'default' }) }
const calls = []
let reply = { code: 0, stdout: 'valid', stderr: '' }
const host = {
  state, getGateway: () => gateway,
  async request(method, params) {
    assert.equal(method, 'shell.exec')
    calls.push(params)
    if (reply instanceof Error) throw reply
    return reply
  },
}
const sandbox = { host, console, setTimeout, clearTimeout }
vm.runInNewContext(source + '\nglobalThis.api = { validateVaultRoot, scanVaultEntries, readManifestRange, shellExec, setVaultUiLanguage, localVaultPath, awaitingVaultTransport }', sandbox)
const { validateVaultRoot, scanVaultEntries, readManifestRange, shellExec, setVaultUiLanguage } = sandbox.api

;(async () => {
  setVaultUiLanguage('en', false)
  assert.equal(await validateVaultRoot('/vault/'), true)
  assert.match(calls.at(-1).command, /-d '\/vault\/\.obsidian'/)
  assert.equal(calls.at(-1).session_id, 'session-a')
  await shellExec('example')
  assert.equal(calls.at(-1).session_id, 'session-a', 'reading a note uses the same contract as validation')
  reply = { result: { code: 0, stdout: 'missing', stderr: '' } }
  assert.equal(await validateVaultRoot('/vault/subfolder'), false)
  reply = { code: 0, stdout: '' }
  await assert.rejects(validateVaultRoot('/vault'), /unreadable response/)
  reply = { stdout: 'valid' }
  await assert.rejects(validateVaultRoot('/vault'), /unreadable response/)
  reply = { code: 1, stdout: '', stderr: 'private details' }
  await assert.rejects(validateVaultRoot('/vault'), /could not execute.*\(1\)$/)
  reply = new Error('private connection details')
  await assert.rejects(validateVaultRoot('/vault'), /could not reach the filesystem gateway/)
  setVaultUiLanguage('fr', false)
  await assert.rejects(validateVaultRoot('/vault'), /joindre la passerelle/)
  reply = Object.assign(new Error('invalid_params'), { code: 4001 })
  await assert.rejects(validateVaultRoot('/vault'), /RPC 4001 invalid_params/)
  await assert.rejects(scanVaultEntries('/vault'), /RPC 4001 invalid_params/)
  const before = calls.length
  state.focusedSessionId = atom(null)
  await assert.rejects(validateVaultRoot('/vault'), /session utilisable/)
  state.focusedSessionId = atom('session-b')
  state.focusedSessionOwner = atom({ connectionId: 'source-b', profile: 'default' })
  await assert.rejects(validateVaultRoot('/vault'), /session utilisable/)
  assert.equal(calls.length, before, 'never retry using an unscoped or foreign session')
  gateway.sessionWire = 'canonical'
  state.focusedSessionId = atom('runtime-secondary')
  state.focusedSessionOwner = atom({ connectionId: 'source-a', profile: 'secondary' })
  const route = { connectionId: 'source-a', profile: 'secondary', targetProfile: 'secondary', mode: 'local' }
  let routes = 0
  host.profileRoutes = async () => { routes++; return [route] }
  host.requestProfile = async (actual, method, params) => {
    assert.equal(actual, route)
    assert.equal(method, 'shell.exec')
    assert.equal(params.session_id, 'runtime-secondary')
    return { code: 0, stdout: 'valid' }
  }
  assert.equal(await validateVaultRoot('/vault'), true, 'a focused session on another profile uses its exact route on this connection')
  assert.equal(await validateVaultRoot('/vault'), true)
  assert.equal(routes, 1, 'note and scan operations reuse profile-route discovery')
  assert.equal(calls.length, before, 'the foreground gateway never receives the other profile’s runtime ID')
  state.focusedSessionOwner = atom({ connectionId: 'source-b', profile: 'secondary' })
  await assert.rejects(validateVaultRoot('/vault'), /session utilisable/)
  gateway.sessionWire = 'legacy'
  reply = { code: 0, stdout: 'valid' }
  assert.equal(await validateVaultRoot('/vault'), true)
  assert.equal(Object.hasOwn(calls.at(-1), 'session_id'), false)
  reply = { code: 0, stdout: '/vault/one.md\n' }
  await assert.rejects(readManifestRange('/tmp/synthetic', 1, 2))
  assert.equal(sandbox.api.localVaultPath('/mnt/c/Users/Synthetic/Vault'), sandbox.api.localVaultPath('C:\\Users\\Synthetic\\Vault'))
  assert.notEqual(sandbox.api.localVaultPath('/home/Synthetic/Vault'), sandbox.api.localVaultPath('/home/synthetic/vault'))
  const waiting = sandbox.api.awaitingVaultTransport
  assert.equal(waiting({ gateway: atom('connecting') }, { wire: null }), true)
  assert.equal(waiting({ gateway: atom('open'), focusedStoredSessionId: atom('stored') }, { wire: 'canonical', session: null }), true)
  assert.equal(waiting({ gateway: atom('open'), focusedStoredSessionId: atom('stored'), focusedSessionId: atom('runtime') },
    { wire: 'canonical', session: 'runtime' }), false)
  assert.equal(waiting({ gateway: atom('closed') }, { wire: null }), false)
  console.log('Vault gateway: canonical and legacy contracts, valid/missing marker, refused/malformed/offline responses, incomplete scan, EN/FR: OK')
})().catch(error => { console.error(error); process.exitCode = 1 })
