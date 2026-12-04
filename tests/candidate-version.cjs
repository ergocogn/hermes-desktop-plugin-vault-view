const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const root = path.join(__dirname, '..')
const source = fs.readFileSync(path.join(root, 'plugin.js'), 'utf8')
assert.match(source, /const VERSION = '0\.5\.4'/, 'release must identify as 0.5.4')
assert.equal(fs.readFileSync(path.join(root, 'desktop/plugin.js'), 'utf8'), source)
assert.match(fs.readFileSync(path.join(root, 'plugin.yaml'), 'utf8'), /^version: 0\.5\.4$/m)
for (const file of ['README.md','README.fr.md','CHAT-NOTES.md','CHANGELOG.md']) {
  const doc = fs.readFileSync(path.join(root,file),'utf8')
  assert.ok(doc.includes('0.5.4'), file + ' identifies the candidate')
}
assert.match(source, /name: 'vault-note', render: function\(props\) \{ return jsx\(TranscriptVaultNoteCard, props\) \}/)
console.log('0.5.4 release identity: OK')
