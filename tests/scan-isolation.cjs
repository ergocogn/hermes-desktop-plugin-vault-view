const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const assert = require('node:assert/strict')
const files = new Map()
let sequence = 0, active = 0, peak = 0, fail = false, focused = 'session-a', switchSession = false
const scopeCalls = []
const fixtures = {
  A: Array.from({ length: 1000 }, (_, i) => '/a/' + 'été'.repeat(28) + i + '.md'),
  B: Array.from({ length: 900 }, (_, i) => '/b/' + i + '.md'),
}
const sandbox = { console, TextDecoder, TextEncoder, Uint8Array, host: {
  getGateway: () => ({ sessionWire: 'canonical' }),
  state: { focusedSessionId: { get: () => focused } },
  request: async (_, { command, session_id }) => {
  scopeCalls.push(session_id)
  let stdout = '', code = 0
  if (command.startsWith('mktemp ')) { stdout = '/tmp/vault-view-manifest-test' + (++sequence); files.set(stdout, []) }
  else if (command.startsWith('umask 077 && ')) {
    const match = command.match(/ > '([^']+)' && wc -l < '([^']+)'/)
    assert.equal(match[1], match[2])
    const data = command.startsWith('umask 077 && find -H ')
      ? ['d/synthetic', 'f/synthetic/Note.md']
      : fixtures[command.match(/fixture([AB])/)[1]]
    files.set(match[1], data)
    stdout = String(data.length)
  }
  else if (command.startsWith('sed ')) {
    const match = command.match(/sed -n '(\d+),(\d+)p' '([^']+)'/)
    active++; peak = Math.max(peak, active)
    await new Promise(resolve => setImmediate(resolve))
    assert.ok(files.has(match[3]), 'manifest must not be deleted while readers run')
    if (fail) code = 1
    else stdout = files.get(match[3]).slice(Number(match[1]) - 1, Number(match[2])).join('\n').slice(-4000)
    if (switchSession) focused = 'session-b'
    active--
  } else if (command.startsWith('unlink ')) files.delete(command.match(/'([^']+)'/)[1])
  else throw Error('Unexpected synthetic command')
  return { result: { code, stdout } }
} } }
const source = require('./plugin-source.cjs')().replace(/^import .*$/gm, '').replace('export default {', 'globalThis.plugin = {')
vm.runInNewContext(source + '\nglobalThis.collect = collectCommandLines; globalThis.scan = scanVaultEntries', sandbox)
;(async () => {
  const results = await Promise.all([sandbox.collect('fixtureA'), sandbox.collect('fixtureB')])
  assert.deepEqual(Array.from(results[0]), fixtures.A)
  assert.deepEqual(Array.from(results[1]), fixtures.B)
  assert.equal(files.size, 0, 'private manifests are cleaned after concurrent scans')
  peak = 0
  await sandbox.collect('fixtureA')
  assert.ok(peak <= 4, 'page reads are bounded per scan')
  fail = true
  await assert.rejects(sandbox.collect('fixtureA'))
  assert.equal(files.size, 0, 'failed scans clean manifests after all workers finish')
  fail = false
  const before = sequence
  const [first, second] = await Promise.all([sandbox.scan('/synthetic'), sandbox.scan('/synthetic/')])
  assert.equal(sequence - before, 1, 'simultaneous opens share a single inventory')
  assert.equal(first, second)
  assert.deepEqual(Array.from(first, entry => entry.path), ['/synthetic/Note.md'])
  switchSession = true
  const beforeSwitch = scopeCalls.length
  await assert.rejects(sandbox.scan('/synthetic'), error => error.code === 'VAULT_SESSION')
  assert.deepEqual(new Set(scopeCalls.slice(beforeSwitch)), new Set(['session-a']))
  assert.equal(files.size, 0, 'switched sessions clean up under the allocating session')
  console.log('Vault View scan isolation: OK (concurrent inventories, bounded reads, private unique manifests, failure cleanup)')
})().catch(error => { console.error(error); process.exitCode = 1 })
