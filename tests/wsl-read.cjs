// Optional integration test: node tests/wsl-read.cjs (requires WSL Ubuntu).
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const assert = require('node:assert/strict')
const { execFileSync } = require('node:child_process')
const fixturePath = path.join(__dirname, '.wsl-read — été.tmp')
const toWsl = file => '/mnt/' + file[0].toLowerCase() + file.slice(2).replace(/\\/g, '/')
const wslPath = toWsl(fixturePath)
const fixture = Buffer.from(('# Été — test\n\nTexte **gras**, euro €, emoji 😀.\n').repeat(280))
let altered = false
const sandbox = {
  TextEncoder, TextDecoder, Uint8Array, atob, btoa, console, crypto: require('node:crypto').webcrypto,
  host: { request: async (_, { command }) => {
    let stdout = execFileSync('wsl.exe', ['-d', process.env.VAULT_TEST_DISTRO || 'Ubuntu', '--', 'sh', '-s'], { input: command + '\n', encoding: 'utf8', windowsHide: true })
    // Mirror the RPC tail and reproduce alteration of one base64 response.
    if (!altered && command.endsWith('| base64')) { stdout = '[REDACTED]'; altered = true }
    return { result: { code: 0, stdout: stdout.slice(-4000) } }
  } },
}
const source = require('./plugin-source.cjs')()
  .replace(/^import .*$/gm, '').replace('export default {', 'globalThis.plugin = {')
vm.runInNewContext(source + '\nglobalThis.read = readVaultFileBytes; globalThis.save = saveNoteFile; globalThis.autosave = autoSaveVaultEdits', sandbox)
fs.writeFileSync(fixturePath, fixture, { flag: 'wx' })
;(async () => {
  try {
    assert.deepEqual(Buffer.from(await sandbox.read(wslPath)), fixture)
    assert.equal(altered, true)
    const edited = 'Écriture atomique — été 😀\nApostrophes : \' et ’ ; texte littéral : $(test), `test`.\n'.repeat(200)
    assert.ok(Buffer.byteLength(edited) > 3000)
    assert.equal(await sandbox.save(wslPath, edited), true)
    assert.equal(fs.readFileSync(fixturePath, 'utf8'), edited)
    fs.writeFileSync(fixturePath, '# Avant\n\nVersion extérieure\n')
    const merged = await sandbox.autosave('synthetic', {
      activePath: wslPath, dirty: true, saved: '# Avant\n\nVersion\n', raw: '# Après\n\nVersion\n',
    }, {})
    assert.equal(merged.ok, true)
    assert.equal(fs.readFileSync(fixturePath, 'utf8'), '# Après\n\nVersion extérieure\n')
    console.log('Vault View WSL I/O: OK (Unicode path, byte read, altered block recovery, atomic write and merge in place with exact Unicode/shell-literal content)')
  } finally { fs.unlinkSync(fixturePath) }
})().catch(error => { console.error(error); process.exitCode = 1 })
