// Synthetic untrusted Canvas content; no real vault, browser or shell access.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const opened = [], requests = []
const sandbox = {
  console, TextEncoder, TextDecoder, Uint8Array, URL, btoa, atob,
  host: { request: async (...args) => { requests.push(args); throw new Error('Unexpected I/O') } },
  jsx: (type, props) => ({ type, props }), jsxs: (type, props) => ({ type, props }),
  useState: initial => [typeof initial === 'function' ? initial() : initial, () => {}],
  useRef: current => ({ current }), useMemo: fn => fn(), useCallback: fn => fn, useEffect() {}, useLayoutEffect() {},
  usePluginI18n: () => key => key, Codicon() {},
}
const source = require('./plugin-source.cjs')()
vm.runInNewContext(source.replace(/^import .*$/gm, '').replace('export default {', 'globalThis.plugin = {') +
  '\nObject.assign(globalThis, { renderCanvas: CanvasDocumentView, updateCanvasText, mergeCanvasEdits, localVaultEntries });', sandbox)
const node = (id, extra) => ({ id, x: 0, y: 0, width: 300, height: 200, ...extra })
const content = JSON.stringify({ nodes: [
  node('text', { type: 'text', text: '# Synthetic\n\n<script>BAD()</script>\n\n[bad](javascript:BAD())\n\n![remote](https://remote.example/image.png)' }),
  node('inside', { type: 'file', file: 'Notes/Target.md' }),
  node('outside', { type: 'file', file: '../outside.md' }),
  node('executable', { type: 'link', url: 'javascript:BAD()' }),
], edges: [{ fromNode: 'inside', toNode: 'outside' }, { fromNode: 'absent', toNode: 'inside' }] })
const props = { content, currentPath: '/vault/Board.canvas', vaultPath: '/vault', files: ['/vault/Notes/Target.md'], onOpen: file => opened.push(file) }
function flatten(value) {
  if (Array.isArray(value)) return value.flatMap(flatten)
  if (!value || typeof value !== 'object') return []
  return [value, ...flatten(value.props?.children)]
}
const tree = flatten(sandbox.renderCanvas(props))
const html = tree.find(item => item.props?.dangerouslySetInnerHTML)?.props.dangerouslySetInnerHTML.__html
assert.ok(html)
assert.doesNotMatch(html, /<script\b|\shref=["']javascript:|\ssrc=["']https?:/i)
assert.match(html, /data-markdown-src="https:\/\/remote\.example/)
assert.equal(opened.length, 0, 'rendering must not navigate')
assert.equal(requests.length, 0, 'rendering must not read files or contact a host')
const cards = tree.filter(item => item.props?.className?.startsWith('ov-canvas-node '))
const event = { target: { closest: () => null } }
cards[2].props.onClick(event)
cards[3].props.onClick(event)
assert.deepEqual(opened, [], 'traversal and executable links must not navigate')
cards[1].props.onClick(event)
assert.deepEqual(opened, ['/vault/Notes/Target.md'], 'an explicit click opens only the listed in-vault note')
assert.equal(requests.length, 0)
assert.equal(props.content, content, 'viewing and navigating preserve Canvas source')
const original = { ...JSON.parse(content), vendor: { custom: true } }
original.nodes[0].extension = 'keep'
original.edges[0].label = 'Keep this edge'
const serialized = JSON.stringify(original)
assert.equal(sandbox.updateCanvasText(serialized, 'missing', 'refused'), serialized)
assert.equal(sandbox.updateCanvasText(serialized, 'inside', 'refused'), serialized)
const edited = JSON.parse(sandbox.updateCanvasText(serialized, 'text', 'A\nB'))
assert.deepEqual(edited.vendor, original.vendor)
assert.deepEqual(edited.edges, original.edges)
assert.equal(edited.nodes[0].extension, 'keep')
assert.equal(edited.nodes[0].text, 'A\nB')
const branch = JSON.parse(sandbox.updateCanvasText(serialized, 'text', 'Branch', 'synthetic-branch'))
assert.deepEqual(branch.nodes.slice(0, -1), original.nodes)
assert.equal(branch.nodes.at(-1).text, 'Branch')
assert.equal(branch.edges.at(-1).toNode, 'synthetic-branch')
const linked = JSON.parse(sandbox.updateCanvasText(serialized, 'text', '', 'synthetic-file', 'Notes/Target.md'))
assert.equal(linked.nodes.at(-1).type, 'file')
assert.equal(linked.nodes.at(-1).file, 'Notes/Target.md')
assert.equal(linked.edges.at(-1).toNode, 'synthetic-file')
const replacement = JSON.parse(sandbox.updateCanvasText(serialized, 'text', '', '', 'Notes/Target.md'))
assert.equal(replacement.nodes.length, original.nodes.length)
assert.deepEqual(replacement.nodes[0], { ...node('text', { type: 'file', file: 'Notes/Target.md' }), extension: 'keep' })
assert.deepEqual(replacement.edges, original.edges)
const originalCanvas = JSON.stringify({ nodes: [node('text', { type: 'text', text: 'Original' })], edges: [] })
const textChange = sandbox.updateCanvasText(originalCanvas, 'text', 'Edited')
const colorChange = JSON.parse(originalCanvas)
colorChange.nodes[0].color = '4'
const combined = JSON.parse(sandbox.mergeCanvasEdits(originalCanvas, textChange, JSON.stringify(colorChange)))
assert.equal(combined.nodes[0].text, 'Edited')
assert.equal(combined.nodes[0].color, '4')
assert.equal(sandbox.mergeCanvasEdits(originalCanvas, textChange, sandbox.updateCanvasText(originalCanvas, 'text', 'External')), null)
const local = sandbox.localVaultEntries({ ok: true, entries: [
  { path: 'Vault.md', name: 'Vault.md' }, { path: 'Folder', name: 'Folder', isDirectory: true },
  { path: '.obsidian', name: '.obsidian', isDirectory: true }, { path: '../blocked.md', name: 'blocked.md' },
] })
assert.deepEqual(Array.from(local, entry => entry.path), ['Folder', 'Vault.md'])
assert.ok(sandbox.renderCanvas({ ...props, content: '{invalid' }), 'invalid JSON has a visible fallback')
console.log('Vault View Canvas security: OK (inert HTML/links/images, confined explicit navigation, unchanged source)')
