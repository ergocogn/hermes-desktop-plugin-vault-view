// Synthetic inventory integration check. Reads no user vault data.
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const assert = require('node:assert/strict')
const { execFileSync } = require('node:child_process')
const names = ['A.md', 'été note.md', 'image.png']
const quote = value => "'" + value.replace(/'/g, "'\"'\"'") + "'"
const shell = command => execFileSync('wsl.exe', ['-d', process.env.VAULT_TEST_DISTRO || 'Ubuntu', '--', 'sh', '-s'], { input: command + '\n', encoding: 'utf8', windowsHide: true })
const temporary = []
const sandbox = { console, setTimeout, clearTimeout, TextEncoder, TextDecoder, Uint8Array, host: { request: async (_, { command }) => {
  const stdout = shell(command)
  if (command.startsWith('mktemp ')) {
    const allocated = stdout.trim(); temporary.push(allocated)
    assert.equal(shell('stat -c %a ' + quote(allocated)).trim(), '600', 'scan manifest is private')
  }
  return { result: { code: 0, stdout: stdout.slice(-4000) } }
} } }
const source = fs.readFileSync(path.join(__dirname, '..', 'plugin.js'), 'utf8').replace(/^import .*$/gm, '').replace('export default {', 'globalThis.plugin = {')
vm.runInNewContext(source + '\nglobalThis.scan = scanVaultEntries; globalThis.validate = validateVaultRoot; globalThis.createMap = createMindMap', sandbox)
;(async () => {
  const fixture = shell('mktemp -d /tmp/vault-view-scan-XXXXXX').trim()
  assert.match(fixture, /^\/tmp\/vault-view-scan-[a-zA-Z0-9]+$/)
  const marker = quote(fixture + '/.obsidian')
  const files = names.map(name => quote(fixture + '/' + name)).join(' ')
  const topic = "L'idée partagée"
  const map = fixture + '/' + topic + '.canvas'
  try {
    assert.equal(await sandbox.validate(fixture), false)
    shell('mkdir ' + marker + ' && touch ' + files)
    assert.equal(await sandbox.validate(fixture), true)
    const entries = await sandbox.scan(fixture)
    assert.deepEqual(Array.from(entries, entry => path.posix.basename(entry.path)).sort(), [...names].sort())
    assert.equal(temporary.length, 2)
    assert.equal(new Set(temporary).size, 2)
    temporary.forEach(file => shell('test ! -e ' + quote(file)))
    assert.equal(await sandbox.createMap(fixture, fixture, topic, 'Départ\n\nSuite'), map)
    const contents = shell('cat ' + quote(map))
    const canvas = JSON.parse(contents)
    assert.deepEqual(canvas.nodes.map(node => node.text), [topic, 'Départ', 'Suite'])
    assert.deepEqual(canvas.edges.map(edge => [edge.fromNode, edge.toNode]), [
      [canvas.nodes[0].id, canvas.nodes[1].id], [canvas.nodes[0].id, canvas.nodes[2].id],
    ])
    await assert.rejects(sandbox.createMap(fixture, fixture, topic + '.canvas', 'Replacement'))
    assert.equal(shell('cat ' + quote(map)), contents)
    await assert.rejects(sandbox.createMap(fixture, fixture, '../escape', ''))
    await assert.rejects(sandbox.createMap(fixture, fixture + '/.obsidian', 'Hidden', ''))
    console.log('Vault View WSL mind map: OK (JSON Canvas, Unicode, confined destination, exclusive creation)')
    console.log('Vault View real WSL scan: OK (Unicode names, private unique manifests, concurrent scan cleanup)')
  } finally {
    shell('rm -f ' + files + ' ' + quote(map))
    shell('if [ -d ' + marker + ' ]; then rmdir ' + marker + '; fi && rmdir ' + quote(fixture))
  }
})().catch(error => { console.error(error); process.exitCode = 1 })
