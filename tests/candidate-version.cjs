const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const root = path.join(__dirname, '..')
const source = fs.readFileSync(path.join(root, 'plugin.js'), 'utf8')
const version = require('../package.json').version
assert.ok(source.includes('const VERSION=' + JSON.stringify(version) + ';'))
assert.equal(fs.readFileSync(path.join(root, 'desktop/plugin.js'), 'utf8'), source)
assert.match(fs.readFileSync(path.join(root, 'plugin.yaml'), 'utf8'), new RegExp('^version: ' + version.replaceAll('.', '\\.') + '$', 'm'))
for (const file of ['README.md','README.fr.md','CHAT-NOTES.md','CHANGELOG.md']) {
  const doc = fs.readFileSync(path.join(root,file),'utf8')
  assert.ok(doc.includes(version), file + ' identifies the candidate')
}
assert.match(require('./plugin-source.cjs')(), /name: 'vault-note', render: function\(props\) \{ return jsx\(TranscriptVaultNoteCard, props\) \}/)
console.log(version + ' release identity: OK')
