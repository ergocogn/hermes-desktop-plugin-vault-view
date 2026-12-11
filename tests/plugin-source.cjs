const fs = require('node:fs')
const path = require('node:path')

module.exports = function pluginSource() {
  const root = path.join(__dirname, '..')
  const generated = fs.readFileSync(path.join(root, 'plugin.js'), 'utf8')
  const runtime = generated.split('// Bundled runtime start\n')[1]?.split('// Bundled runtime end\n')[0]
  if (!runtime) throw new Error('Run npm run build before testing')
  return fs.readFileSync(path.join(root, 'src', 'plugin.js'), 'utf8')
    .replace('// Insert bundled Vault View libraries here.', () => runtime)
}
