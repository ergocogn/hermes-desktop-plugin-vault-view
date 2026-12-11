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
const source = require('./plugin-source.cjs')().replace(/^import .*$/gm, '').replace('export default {', 'globalThis.plugin = {')
vm.runInNewContext(source + '\nObject.assign(globalThis, { scan: scanVaultEntries, validate: validateVaultRoot, createMap: createMindMap, createFolder: createVaultFolder, createNote: createNoteFile, moveNote: renameNoteFile })', sandbox)
;(async () => {
  const fixture = shell('mktemp -d /tmp/vault-view-scan-XXXXXX').trim()
  assert.match(fixture, /^\/tmp\/vault-view-scan-[a-zA-Z0-9]+$/)
  const marker = quote(fixture + '/.obsidian')
  const files = names.map(name => quote(fixture + '/' + name)).join(' ')
  const alias = fixture + '/alias'
  const folder = quote(fixture + '/folder')
  const nested = quote(fixture + '/folder/nested.md')
  const linkedFile = quote(fixture + '/folder/link.md')
  const hidden = quote(fixture + '/.obsidian/hidden.md')
  const topic = "L'idée partagée"
  const map = fixture + '/Nouvelle section/' + topic + '.canvas'
  const createdFolder = fixture + '/Nouvelle section'
  const createdNote = createdFolder + '/Nouvelle note.md'
  const movedNote = fixture + '/folder/Nouvelle note.md'
  try {
    assert.equal(await sandbox.validate(fixture), false)
    shell('mkdir ' + marker + ' ' + folder + ' && touch ' + files + ' ' + nested + ' ' + hidden)
    shell('ln -s ' + quote(fixture) + ' ' + quote(alias) + ' && ln -s ../A.md ' + linkedFile)
    assert.equal(await sandbox.validate(fixture), true)
    const entries = await sandbox.scan(alias)
    assert.deepEqual(Array.from(entries, entry => [path.posix.relative(alias, entry.path), entry.type]).sort(), [
      ...names.map(name => [name, 'file']), ['folder', 'dir'], ['folder/nested.md', 'file'],
    ].sort())
    assert.equal(temporary.length, 1, 'files and folders share a single private manifest')
    temporary.forEach(file => shell('test ! -e ' + quote(file)))
    assert.equal(await sandbox.createFolder(fixture, fixture, 'Nouvelle section'), createdFolder)
    await assert.rejects(sandbox.createFolder(fixture, fixture, 'Nouvelle section'))
    assert.equal(await sandbox.createNote(fixture, createdFolder, 'Nouvelle note'), createdNote)
    await assert.rejects(sandbox.createNote(fixture, createdFolder, '../invalid'), /invalid|invalide/i)
    shell("printf %s 'original' > " + quote(createdNote))
    await assert.rejects(sandbox.createNote(fixture, createdFolder, 'Nouvelle note.md'), /exists|existe/i)
    assert.equal(shell('cat ' + quote(createdNote)), 'original')
    assert.equal(await sandbox.moveNote(createdNote, movedNote), true)
    assert.equal(shell('cat ' + quote(movedNote)), 'original')
    shell('test ! -e ' + quote(createdNote))
    assert.equal(await sandbox.moveNote(movedNote, createdNote), true)
    await assert.rejects(sandbox.createNote(fixture, '/tmp', 'Not inside'), /inside|rester/i)
    const refreshed = await sandbox.scan(fixture)
    assert.ok(refreshed.some(entry => entry.type === 'dir' && entry.path === createdFolder))
    assert.ok(refreshed.some(entry => entry.type === 'file' && entry.path === createdNote))
    temporary.forEach(file => shell('test ! -e ' + quote(file)))
    assert.equal(await sandbox.createMap(fixture, createdFolder, topic, 'Départ\n\nSuite'), map)
    const contents = shell('cat ' + quote(map))
    const canvas = JSON.parse(contents)
    assert.deepEqual(canvas.nodes.map(node => node.text), [topic, 'Départ', 'Suite'])
    assert.deepEqual(canvas.edges.map(edge => [edge.fromNode, edge.toNode]), [
      [canvas.nodes[0].id, canvas.nodes[1].id], [canvas.nodes[0].id, canvas.nodes[2].id],
    ])
    await assert.rejects(sandbox.createMap(fixture, createdFolder, topic + '.canvas', 'Replacement'))
    assert.equal(shell('cat ' + quote(map)), contents)
    await assert.rejects(sandbox.createMap(fixture, fixture, '../escape', ''))
    await assert.rejects(sandbox.createMap(fixture, fixture + '/.obsidian', 'Hidden', ''))
    console.log('Vault View WSL mind map: OK (JSON Canvas, Unicode, confined destination, exclusive creation)')
    console.log('Vault View real WSL scan: OK (Unicode names, root alias, pruned paths, private manifest cleanup)')
  } finally {
    shell('rm -f ' + files + ' ' + quote(map) + ' ' + quote(alias) + ' ' + linkedFile + ' ' + nested + ' ' + hidden)
    shell('rm -f ' + quote(createdNote) + ' ' + quote(movedNote) + ' && if [ -d ' + quote(createdFolder) + ' ]; then rmdir ' + quote(createdFolder) + '; fi')
    shell('if [ -d ' + folder + ' ]; then rmdir ' + folder + '; fi')
    shell('if [ -d ' + marker + ' ]; then rmdir ' + marker + '; fi && rmdir ' + quote(fixture))
  }
})().catch(error => { console.error(error); process.exitCode = 1 })
