// SDK behavior harness for workspace tabs; no Hermes DOM or real notes.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')

const source = require('./plugin-source.cjs')()
  .replace(/^import .*$/gm, '')
  .replace('export default {', 'globalThis.plugin = {')
const panes = new Map()
const visibility = new Map()
const registrations = []
const disposers = []
const saved = new Map()
const opened = []
const closed = []
const revealed = []
const atom = id => {
  if (!visibility.has(id)) {
    let visible = false
    const listeners = new Set()
    visibility.set(id, {
      get: () => visible,
      listen(fn) { listeners.add(fn); return () => listeners.delete(fn) },
      set(next) { visible = next; listeners.forEach(fn => fn(next)) },
      listenerCount: () => listeners.size,
    })
  }
  return visibility.get(id)
}
const sandbox = {
  console, TextEncoder, TextDecoder, Uint8Array, URL, atob, btoa,
  setTimeout: () => 1, clearTimeout() {}, setInterval: () => 2, clearInterval() {},
  host: {
    state: {},
    paneVisibility: atom,
    revealPane(id) {
      revealed.push(id)
      atom(id).set(true)
    },
    openWorkspace(id, options) {
      assert.equal(typeof options.render, 'function', 'every restored or existing workspace registration requires a render function')
      opened.push({ id, dock: options.dock, surface: options.surface, title: options.title })
      panes.set(id, options)
      return () => { closed.push(id); panes.delete(id); atom('plugin-workspace:' + id).set(false); options.onClose() }
    },
  },
  PALETTE_AREA: 'palette',
  vaultTranscriptSdk: { TRANSCRIPT_DIRECTIVE_AREA: 'transcript.directives', ROUTES_AREA: 'routes',
    SIDEBAR_NAV_AREA: 'sidebar.nav', SIDEBAR_NAV_PREFS_AREA: 'sidebarNav.prefs' },
  COMPOSER_AREAS: { middleware: 'middleware', attachments: 'attachments' },
  Codicon() {}, jsx: (type, props) => ({ type, props }), jsxs: (type, props) => ({ type, props }),
  useState: value => [typeof value === 'function' ? value() : value, () => {}], useRef: value => ({ current: value }),
  useEffect() {}, useCallback: fn => fn, useMemo: fn => fn(),
  useTheme: () => ({}), usePluginI18n: () => key => key,
}
sandbox.globalThis = sandbox
vm.runInNewContext(source + `
globalThis.testTabs = {
  open: path => openVaultTab(path),
  active: () => activeVaultTabId,
  count: () => vaultTabs.size,
  updatePath: (id, path) => { const tab = vaultTabs.get(id); tab.path = path; tab.updateTitle() },
  dirty: (id, path) => { vaultTabs.get(id).snapshot = { activePath: path, rawContent: 'draft', savedContent: 'disk' } },
}`, sandbox)
const ctx = {
  storage: {
    get: (key, fallback) => saved.get(key) ?? fallback,
    set: (key, value) => saved.set(key, value),
  },
  i18n: { register() {}, t: key => key },
  register: entry => registrations.push(entry),
  onDispose: fn => disposers.push(fn),
}
sandbox.plugin.register(ctx)
const titlebarContribution = registrations.find(entry => entry.id === 'show-vault-titlebar')
assert.equal(titlebarContribution.area, 'titleBar.right', 'the toggle uses the public interactive titlebar slot')
const titlebarElement = titlebarContribution.render()
const titlebarButton = titlebarElement.type(titlebarElement.props)
const toggle = () => titlebarButton.props.onClick({ stopPropagation() {} })
const nav = registrations.find(entry => entry.area === 'sidebar.nav')
assert.equal(nav.data.label, 'Vault View')
const sidebarRoute = registrations.find(entry => entry.area === 'routes' && entry.data.path === nav.data.path)
const placements = registrations.find(entry => entry.area === 'sidebarNav.prefs').data.order
assert.equal(placements[placements.indexOf('kanban:kanban-nav') + 1], 'vault-view:' + nav.id)
const openFromSidebar = sidebarRoute.render().props.onOpen
assert.equal(titlebarButton.props.style.order, -1000, 'CSS ordering moves the interactive control before native titlebar actions')
assert.equal(titlebarButton.props['aria-pressed'], false, 'titlebar shortcut starts inactive while Vault View is hidden')
const first = toggle()
assert.match(first, /^vault-view:(?:workspace|tab:[a-z0-9-]+)$/)
assert.equal(opened[0].dock.pane, 'workspace', 'first tab uses the SDK workspace dock')
assert.equal(opened[0].dock.pos, 'right')
assert.equal(opened[0].surface, 'tool-panel')
assert.ok(placements.indexOf('connections') < placements.indexOf('kanban:kanban-nav'))
assert.equal(placements.at(-1), 'vault-view:nav')
assert.equal(toggle(), true, 'a registered Vault View pane is masked without relying on visibility heuristics')
assert.equal(closed.length, 1)
assert.equal(sandbox.testTabs.count(), 1, 'masking preserves tab metadata')
assert.equal(openFromSidebar(), first, 'sidebar restores the same masked workspace')
assert.equal(openFromSidebar(), first, 'the second sidebar click keeps Vault View open')
assert.equal(opened.length, 2, 'closing Vault View does not open another workspace')
assert.equal(openFromSidebar(), first, 'the next click reveals the same tab')
const second = sandbox.testTabs.open('/synthetic/Second.md')
assert.notEqual(second, first)
assert.equal(opened[2].dock.pane, 'plugin-workspace:' + first, 'new tab anchors only to Vault View')
assert.equal(sandbox.testTabs.count(), 2)
assert.equal(sandbox.testTabs.open('/synthetic/Second.md'), second, 'opening the same note focuses its existing tab')
assert.equal(opened.length, 3, 'reopening the same note does not register a duplicate pane')
atom('plugin-workspace:' + first).set(true)
assert.equal(sandbox.testTabs.active(), first, 'SDK visibility selects the active Vault View tab')
assert.equal(toggle(), true, 'visible workspace can be hidden')
assert.equal(closed.length, 3, 'each mask operation retires every currently registered Vault View pane')
assert.equal(sandbox.testTabs.count(), 2, 'hide preserves tab metadata')
assert.equal(atom('plugin-workspace:' + first).listenerCount(), 0, 'hide releases visibility listeners')
assert.ok(toggle(), 'hidden workspace can be restored')
assert.equal(sandbox.testTabs.count(), 2, 'restore does not duplicate tabs')
assert.equal(opened[3].dock.pane, 'workspace', 'the first restored pane anchors beside the conversation, not a suspended Vault View pane')
assert.equal(opened[3].dock.pos, 'right')
assert.equal(opened[4].dock.pane, 'plugin-workspace:' + opened[3].id, 'the next restored pane joins the registered Vault View group')
assert.equal(panes.get(opened[4].id).render().props.onHide, undefined, 'the note pane has no extra hide action')
for (const side of ['left', 'right']) {
  let visible = true
  const props = { side, visible, label: 'Hide ' + side, onChange: value => { visible = value } }
  const openedColumn = sandbox.VaultColumnToggle(props)
  assert.equal(openedColumn.props.children.props.name, 'layout-sidebar-right')
  assert.equal(openedColumn.props.children.props.style?.transform, side === 'left' ? 'scaleX(-1)' : undefined)
  assert.equal(openedColumn.props['aria-pressed'], true)
  openedColumn.props.onClick()
  assert.equal(visible, false)
  const closedColumn = sandbox.VaultColumnToggle({ ...props, visible, label: 'Show ' + side })
  assert.equal(closedColumn.props.children.props.name, openedColumn.props.children.props.name)
  assert.equal(closedColumn.props['aria-pressed'], false)
  assert.equal(closedColumn.props['aria-label'], 'Show ' + side)
  closedColumn.props.onClick()
  assert.equal(visible, true)
}
assert.equal(sandbox.EditIcon({ name: 'pushpin' }).type, 'svg', 'pinning uses a pushpin icon rather than the host map marker')
const directive = registrations.find(entry => entry.area === 'transcript.directives' && entry.data?.name === 'vault-note')
const renderCard = relative => { const element = directive.data.render({ attrs: { vault: 'synthetic', path: relative }, vaultPath: '/synthetic', sessionId: 'chat-a', streaming: false }); return element.type(element.props) }
assert.equal(renderCard('Missing.md').props.children[3].props.children, 'transcriptOpenNote', 'a closed note shows Open in Vault View')
const card = renderCard('Second.md')
assert.equal(card.props.children.length, 4, 'the card has one note action beside Download')
const hideButton = card.props.children[3]
assert.equal(hideButton.props.children, 'hideNote', 'Hide note replaces Open while the note is open')
assert.equal(hideButton.props.onClick(), false, 'a card from another conversation cannot hide the workspace')
assert.equal(sandbox.testTabs.count(), 2)
sandbox.host.state.focusedStoredSessionId = { get: () => 'chat-a' }
assert.equal(hideButton.props.onClick(), true, 'the deep-link card hides Vault View when its conversation is focused')
assert.equal(sandbox.testTabs.count(), 2, 'the card hide action preserves tabs')
assert.equal(renderCard('Second.md').props.children[3].props.children, 'transcriptOpenNote', 'Open replaces Hide note when its tab is masked')
const reader = registrations.find(entry => entry.area === 'hermes-bots.markdownAttachment').data
const attached = '# Été\n\n<img src="example.invalid">'
const receipt = { name: 'Été.md', key: 'room A/event 1/receipt', bytes: new TextEncoder().encode(attached) }
reader.open(receipt)
const snapshotId = opened.at(-1).id
assert.equal(panes.get(snapshotId).render().type, 'pre')
assert.equal(panes.get(snapshotId).render().props.children, attached)
reader.open(receipt)
assert.equal(opened.at(-1).id, snapshotId, 'reopening the receipt reuses its pane')
assert.throws(() => reader.open({ ...receipt, bytes: Uint8Array.of(0xff) }))
disposers.forEach(fn => fn())
assert.equal(panes.has(snapshotId), false, 'unloading releases the room copy')
assert.equal(atom('plugin-workspace:' + first).listenerCount(), 0, 'dispose releases visibility listeners')
console.log('Vault View workspace tabs: OK (SDK dock, visibility selection, hide/restore, listener cleanup)')

;(async () => {
  const stage = []
  sandbox.useEffect = effect => { effect() }
  sandbox.host.state = {
    overviewOpen: atom('overview'),
    focusedStoredSessionId: { get: () => 'stored-chat' },
    focusedSessionOwner: { get: () => ({ connectionId: 'chat-source', profile: 'chat-agent' }) },
    connectionId: { get: () => 'other-source' },
    profile: { get: () => 'other-agent' },
  }
  sandbox.host.navigate = path => stage.push(path)
  sandbox.host.openSession = () => { throw Error('changing the active session is not permitted') }
  sandbox.window = {
    location: { href: 'https://synthetic.test/#/vault-view' },
    navigation: { currentEntry: { index: 1 }, entries: () => [
      { sameDocument: true, url: 'https://synthetic.test/#/bots/conversation' },
    ] },
  }
  sandbox.VaultSidebarPage({ onOpen: options => stage.push(options.standalone ? 'standalone' : 'toggle Vault View') })
  assert.deepEqual(stage, ['/bots/conversation', 'toggle Vault View'])
})().catch(error => { console.error(error); process.exitCode = 1 })

;(async () => {
  sandbox.window = undefined
  const fallbackDisposers = []
  const granted = { id: 'granted', path: '/synthetic' }
  let grantedFolders = []
  sandbox.plugin.register({ ...ctx, files: {
    requestFolder() { throw Error('preview must not prompt for a folder') },
    folders: async () => grantedFolders,
    readText: async (id, path) => ({ ok: id === granted.id && path === 'Exact.md', text: '# Local note' }),
  }, onDispose: fn => fallbackDisposers.push(fn) })
  saved.set('vault-view:vault-path', '/synthetic')
  sandbox.host.getGateway = () => ({ sessionWire: 'canonical' })
  sandbox.host.state.focusedStoredSessionId = { get: () => 'chat-a' }
  sandbox.host.state.focusedSessionId = { get: () => 'runtime-a' }
  sandbox.host.request = async () => { throw Object.assign(new Error('permission_denied'), { code: 4003 }) }
  const target = { vault: 'synthetic', path: 'Exact.md' }
  const beforePreview = opened.length
  assert.equal(await sandbox.actOnTranscriptVaultNote(target, 'chat-a', 'open'), false)
  assert.equal(opened.length, beforePreview, 'an unavailable live note must not open an empty folder pane')
  const delivery = { path: '/somewhere/Exact.md', resolveUrl: async () => 'data:text/markdown;base64,IyBEZWxpdmVyZWQ=' }
  const delivered = await sandbox.actOnTranscriptVaultNote(target, 'chat-a', 'open', delivery)
  assert.equal(panes.get(delivered).render().type.name, 'DeliveredNotePreview')
  assert.equal(panes.get(delivered).render().props.text, '# Delivered')
  assert.equal(await sandbox.actOnTranscriptVaultNote(target, 'chat-a', 'open', delivery), delivered)
  assert.equal(opened.length, beforePreview + 1, 'repeated click reveals the same preview')
  grantedFolders = [granted]
  const requested = await sandbox.actOnTranscriptVaultNote(target, 'chat-a', 'open')
  assert.equal(panes.get(requested).render().props.localOnly, true, 'a refused terminal session uses the independent SDK folder reader')
  assert.equal(panes.get(requested).render().props.initialPath, '/synthetic/Exact.md')
  assert.equal(opened.at(-1).surface, 'tool-panel')
  fallbackDisposers.forEach(fn => fn())
  delete sandbox.host.getGateway
  delete sandbox.host.request
  const dirtyRegistration = []
  sandbox.plugin.register({ ...ctx, onDispose: fn => dirtyRegistration.push(fn) })
  const id = sandbox.testTabs.open('/synthetic/Draft.md')
  atom('plugin-workspace:' + id).set(true)
  sandbox.testTabs.updatePath(id, '/synthetic/Next.md')
  assert.equal(opened.at(-1).id, id)
  assert.equal(opened.at(-1).title, 'Next')
  sandbox.testTabs.dirty(id, '/synthetic/Next.md')
  const registrationsBeforeClose = opened.length
  panes.get(id).onClose()
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(opened.length, registrationsBeforeClose, 'keeping a draft does not reopen the closed tab')
  assert.ok(Array.from(saved).some(([key, value]) => key.includes(':draft:') && key.includes('Next.md') && value.raw === 'draft'))
  dirtyRegistration.forEach(dispose => dispose())
})().catch(error => { console.error(error); process.exitCode = 1 })
