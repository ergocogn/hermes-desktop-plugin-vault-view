const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const assert = require('node:assert/strict')
let now = 1_800_000_000_000
let revision = 1
let tamper = false
let reads = 0
let noteStats = 0
let failNoteReads = false
let malformedNoteProbe = false
let connection = 'first'
let switchConnectionDuringWrite = false
const files = new Map([['/vault/note.md', Buffer.from('original')], ['/vault/image.png', Buffer.from('image-one')]])
const persisted = []
const sandbox = {
  console: { error() {} }, TextDecoder, TextEncoder, Uint8Array, atob, btoa, crypto: require('node:crypto').webcrypto,
  Date: class extends Date { static now() { return now } },
  setTimeout: fn => { sandbox.flush = fn; return 1 }, clearTimeout() {},
  host: { state: { connectionId: { get: () => connection } }, notifyError() {}, request: async (_, { command }) => {
    let stdout = ''
    if (command.startsWith('printf %s ')) {
      const matches = command.match(/printf %s '([^']*)'.*> '([^']+)'/)
      const bytes = Buffer.from(matches[1], 'base64')
      if (tamper && bytes.length) bytes[0] ^= 1
      files.set(matches[2], bytes)
    } else if (command.startsWith('cp -p')) {
      const matches = command.match(/cp -p '([^']+)' '([^']+)'/)
      files.set(matches[2], Buffer.from(files.get(matches[1])))
    } else if (command.startsWith('wc -c')) {
      stdout = String(files.get(command.match(/< '([^']+)'/)[1]).length)
      if (switchConnectionDuringWrite) connection = 'changed-during-write'
    }
    else if (command.startsWith('mv -f')) {
      const matches = command.match(/mv -f '([^']+)' '([^']+)'/)
      files.set(matches[2], files.get(matches[1])); files.delete(matches[1])
    } else if (command.startsWith('unlink ')) files.delete(command.match(/unlink '([^']+)'/)[1])
    else if (command.startsWith('if [ -f')) {
      if (command.includes('VAULT_NOTE_ABSENT')) {
        noteStats++
        const file = files.get(command.match(/\[ -f '([^']+)'/)[1])
        if (!malformedNoteProbe) stdout = file ? file.length + '|revision-' + revision : 'VAULT_NOTE_ABSENT'
      } else stdout = 'revision-' + revision
    }
    else if (command.startsWith('case ')) stdout = '/vault\n/vault/image.png'
    else if (command.startsWith('stat ')) {
      const target = command.match(/-- '([^']+)'/)[1]
      if (target.endsWith('.md')) noteStats++
      stdout = String(files.get(target).length) + (command.includes('%s|') ? '|revision-' + revision : '')
    } else if (command.startsWith('tail ')) {
      reads++
      const target = command.match(/tail -c \+\d+ '([^']+)'/)[1]
      if (failNoteReads && target.endsWith('.md')) throw new Error('gateway disconnected')
      const start = Number(command.match(/tail -c \+(\d+)/)[1]) - 1
      const length = Number(command.match(/head -c (\d+)/)[1])
      stdout = files.get(target).subarray(start, start + length).toString('base64')
    } else throw Error('Unexpected command: ' + command)
    return { result: { code: 0, stdout } }
  } },
}
const source = require('./plugin-source.cjs')()
  .replace(/^import .*$/gm, '').replace('export default {', 'globalThis.plugin = {')
vm.runInNewContext(source + '\nglobalThis.api = { VaultLruCache, cachedReadingMarkdown, marked, readImageOriginal, readNoteForNavigation, NoteContentCache, vaultNoteIndex, loadAllNoteContents, readNoteFile, noteDiskRevision, searchVaultContents, saveNoteFile, autoSaveVaultEdits, loadParkedVaultDraft, parkedVaultDraftKey, captureVaultShellScope, loadImageDataUrl, reportPluginError, incidentSnapshot, setContext(ctx) { pluginCtx = ctx; vaultSessionContext.vaultPath = "/vault" } }', sandbox)
const api = sandbox.api
api.setContext({ storage: { set(_, value) { persisted.push(JSON.stringify(value)); return Promise.resolve() } } })

;(async () => {
  const bounded = new api.VaultLruCache(8)
  bounded.set('a', { bytes: 4 }); bounded.set('b', { bytes: 4 }); bounded.get('a'); bounded.set('c', { bytes: 4 })
  assert.equal(bounded.has('b'), false, 'evict least recently used result')
  assert.equal(bounded.bytes, 8)
  bounded.clear(); assert.equal(bounded.bytes, 0)
  files.set('/vault/note.md', Buffer.from('# Synthetic note\n' + 'A long synthetic paragraph.\n'.repeat(1000)))
  const cold = await api.readNoteForNavigation('/vault/note.md')
  assert.equal(noteStats, 2, 'cold navigation checks the revision once before and once after the read')
  const navigationReads = reads
  assert.ok(navigationReads > 10, 'long note exercises chunked transport')
  assert.equal((await api.readNoteForNavigation('/vault/note.md')).content, cold.content)
  assert.equal(reads, navigationReads, 'returning to unchanged note performs zero byte reads')
  assert.equal(noteStats, 3, 'warm navigation needs only one revision probe')
  assert.equal((await api.readNoteForNavigation('/vault/note.md', null, '', undefined, true)).content, cold.content)
  assert.equal(noteStats, 3, 'recent same-scope navigation paints without a gateway probe')
  assert.equal(await api.noteDiskRevision('/vault/absent.md'), '', 'missing files return an explicit absence marker')
  malformedNoteProbe = true
  await assert.rejects(api.noteDiskRevision('/vault/note.md'), 'empty responses cannot masquerade as missing files')
  malformedNoteProbe = false
  revision++; files.set('/vault/note.md', Buffer.from('external edit'))
  assert.equal((await api.readNoteForNavigation('/vault/note.md')).content, 'external edit')
  assert.ok(reads > navigationReads, 'navigation detects external edit')
  const original = await api.readImageOriginal('/vault/image.png')
  const originalReads = reads
  assert.deepEqual(await api.readImageOriginal('/vault/image.png'), original)
  assert.equal(reads, originalReads, 'reopening detail reuses original bytes')
  revision++; files.set('/vault/image.png', Buffer.from('replacement'))
  assert.notDeepEqual(await api.readImageOriginal('/vault/image.png'), original)
  const parse = api.marked.parse; let parses = 0
  api.marked.parse = () => { parses++; return '<p>synthetic</p>' }
  const options = { currentPath: '/vault/note.md', vaultPath: '/vault', allFiles: [], allAssets: [], headingOffset: 0 }
  api.cachedReadingMarkdown('synthetic', options); api.cachedReadingMarkdown('synthetic', options)
  assert.equal(parses, 1, 'navigation reuses rendered Markdown')
  api.cachedReadingMarkdown('changed', options); assert.equal(parses, 2)
  api.cachedReadingMarkdown('changed', { ...options, allAssets: ['/vault/new.png'] }); assert.equal(parses, 3)
  api.marked.parse = parse
  const unsafe = api.marked.parse('<script>alert(1)</script>\n\n[bad](javascript:alert%281%29)\n\n![bad](file:///private/file.png)', options)
  assert.doesNotMatch(unsafe, /<script|\shref="javascript:|\ssrc="file:/i, 'note markup cannot activate scripts or arbitrary external local URLs')
  assert.match(unsafe, /&lt;script&gt;/)
  assert.match(api.marked.parse('[safe](https://example.com)', options), /href="https:\/\/example.com"/)
  const escapedImage = api.marked.parse('![outside](../../../private.png)', { ...options, allAssets: ['/private.png'] })
  assert.doesNotMatch(escapedImage, /data-local-path="\/private\.png"|src="file:\/\/\/private\.png"/, 'image traversal cannot read outside the selected vault')
  const insideImage = api.marked.parse('![inside](assets/inside.png)', { ...options, allAssets: ['/vault/assets/inside.png'] })
  assert.match(insideImage, /data-local-path="\/vault\/assets\/inside.png"/)
  const cache = new api.NoteContentCache(64)
  cache.set('/vault/one.md', '[[Target]] #tag ' + 'x'.repeat(40))
  assert.equal(cache.size, 0, 'oversized raw note must be evicted')
  assert.match(api.vaultNoteIndex.get('/vault/one.md'), /\[\[Target(?:\|Target)?\]\]/, 'graph summary survives raw eviction')
  await api.loadAllNoteContents(['/vault/note.md'])
  const indexedReads = reads
  await api.loadAllNoteContents(['/vault/note.md'])
  assert.equal(reads, indexedReads, 'unchanged revision avoids content reads')
  revision++
  await api.loadAllNoteContents(['/vault/note.md'])
  assert.ok(reads > indexedReads, 'changed revision rereads content')
  await api.loadAllNoteContents([])
  assert.equal(api.vaultNoteIndex.size, 0, 'removed notes leave the index')
  const beforeCancel = reads
  const beforeCancelStats = noteStats
  await assert.rejects(api.readNoteFile('/vault/note.md', () => true), error => error.code === 'FILE_READ_CANCELLED')
  assert.equal(reads, beforeCancel, 'cancelled load starts no byte reads')
  assert.equal(noteStats, beforeCancelStats, 'cancelled load starts no metadata reads')
  const largeNote = 'été 😀\n'.repeat(500)
  assert.ok(Buffer.byteLength(largeNote) > 3000)
  assert.equal(await api.saveNoteFile('/vault/note.md', largeNote), true)
  assert.equal(files.get('/vault/note.md').toString(), largeNote)
  const oldRevision = await api.noteDiskRevision('/vault/note.md')
  revision++
  assert.equal(await api.saveNoteFile('/vault/note.md', 'obsolete write', undefined, oldRevision), false)
  assert.equal(files.get('/vault/note.md').toString(), largeNote, 'a concurrent edit cannot be overwritten after the save check')
  switchConnectionDuringWrite = true
  assert.equal(await api.saveNoteFile('/vault/note.md', 'wrong gateway'), false)
  switchConnectionDuringWrite = false
  connection = 'first'
  assert.equal(files.get('/vault/note.md').toString(), largeNote, 'a connection switch aborts a write before replacement')
  for (const path of files.keys()) if (path.includes('.tmp-')) files.delete(path)
  tamper = true
  assert.equal(await api.saveNoteFile('/vault/note.md', 'new text'), false)
  assert.equal(files.get('/vault/note.md').toString(), largeNote, 'same-size corruption must never replace original')
  assert.equal(Array.from(files.keys()).some(name => name.includes('.tmp-')), false)
  tamper = false
  files.set('/vault/bad.md', Buffer.from([0x80, 0x99]))
  await api.readNoteFile('/vault/bad.md')
  assert.equal(await api.saveNoteFile('/vault/bad.md', 'repaired'), true)
  const backup = Array.from(files.keys()).find(name => name.includes('.utf8-recovery-'))
  assert.deepEqual(files.get(backup), Buffer.from([0x80, 0x99]))
  const editedPath = '/vault/autosave.md'
  files.set(editedPath, Buffer.from('starting version'))
  const scope = api.captureVaultShellScope()
  const applied = { path: editedPath, signature: await api.noteDiskRevision(editedPath), scope }
  const editor = { activePath: editedPath, raw: 'first change', saved: 'starting version', dirty: true }
  const recoveryKey = api.parkedVaultDraftKey('autosave-tab', editedPath, scope)
  const firstSave = api.autoSaveVaultEdits('autosave-tab', editor, applied)
  const secondSave = api.autoSaveVaultEdits('autosave-tab', { ...editor, raw: 'second change' }, applied)
  assert.equal((await firstSave).ok, true)
  assert.equal((await secondSave).ok, true)
  assert.equal(files.get(editedPath).toString(), 'second change', 'rapid autosaves write in order')
  assert.equal(await api.loadParkedVaultDraft(recoveryKey), null, 'successful autosave needs no recovery')
  files.set(editedPath, Buffer.from('external version'))
  revision++
  const conflict = await api.autoSaveVaultEdits('autosave-tab', { ...editor, saved: 'second change', raw: 'local change' }, applied)
  assert.equal(conflict.ok, false)
  assert.equal(files.get(editedPath).toString(), 'external version', 'autosave must preserve an external edit')
  assert.equal((await api.loadParkedVaultDraft(recoveryKey)).raw, 'local change', 'failed autosave retains recoverable edits')
  const recovered = await api.autoSaveVaultEdits('autosave-tab', {
    ...editor, vaultPath: '/vault', saved: 'second change', raw: 'local change',
  }, applied)
  assert.equal(recovered.ok, false)
  assert.equal((await api.loadParkedVaultDraft(recoveryKey)).raw, 'local change')
  assert.equal(files.get(editedPath).toString(), 'external version')
  assert.deepEqual(Array.from(files.keys()).filter(path => path.includes('autosave')), [editedPath])
  files.set(editedPath, Buffer.from('Title\n\nBody on disk\n'))
  revision++
  const merged = await api.autoSaveVaultEdits('autosave-tab', {
    ...editor, saved: 'Title\n\nBody\n', raw: 'New title\n\nBody\n',
  }, applied)
  assert.equal(merged.ok, true)
  assert.equal(files.get(editedPath).toString(), 'New title\n\nBody on disk\n')
  assert.deepEqual(Array.from(files.keys()).filter(path => path.includes('autosave')), [editedPath])
  const first = await api.loadImageDataUrl('/vault/image.png')
  const readCount = reads
  assert.equal(await api.loadImageDataUrl('/vault/image.png'), first)
  assert.equal(reads, readCount, 'unchanged image reuses its bytes')
  now += 30001
  await api.loadImageDataUrl('/vault/image.png')
  assert.ok(reads > readCount, 'cached original fallback expires so thumbnail generation can recover')
  revision++
  files.set('/vault/image.png', Buffer.from('image-two'))
  assert.notEqual(await api.loadImageDataUrl('/vault/image.png'), first)
  const beforeForce = reads
  await api.loadImageDataUrl('/vault/image.png', true)
  assert.ok(reads > beforeForce)
  const error = new Error('PRIVATE-NOTE /private/path token-secret')
  api.reportPluginError('note read failed', error)
  api.reportPluginError('note read failed', error)
  const incident = api.incidentSnapshot().find(entry => entry.code === 'NOTE_READ_FAILED')
  assert.equal(incident.count, 2)
  files.set('/vault/retry.md', Buffer.from('Synthetic recovery test'))
  failNoteReads = true
  const beforeFailure = reads
  await api.loadAllNoteContents(['/vault/retry.md'])
  assert.equal(reads, beforeFailure + 1, 'a gateway error interrupts the read without retries in alternate encodings')
  await api.loadAllNoteContents(['/vault/retry.md'])
  await api.searchVaultContents(['/vault/retry.md'], 'recovery')
  assert.equal(reads, beforeFailure + 1, 'automatic search and indexing share the same failure backoff')
  await api.searchVaultContents(['/vault/note.md'], 'recovery')
  assert.equal(reads, beforeFailure + 1, 'a disconnected gateway pauses background reads for other notes too')
  failNoteReads = false
  assert.equal((await api.readNoteForNavigation('/vault/retry.md')).content, 'Synthetic recovery test', 'explicit navigation immediately retries')
  const recoveredReads = reads
  await api.loadAllNoteContents(['/vault/retry.md'])
  assert.equal(reads, recoveredReads, 'indexing reuses the successfully validated navigation snapshot')
  connection = 'second'
  files.set('/vault/retry.md', Buffer.from('Synthetic separate test'))
  assert.equal((await api.readNoteForNavigation('/vault/retry.md')).content, 'Synthetic separate test',
    'same-size snapshots with identical metadata are isolated across gateway connections')
  assert.equal(reads, recoveredReads + 1)
  const openNoteSource = source.slice(source.indexOf('  const openNote = useCallback('), source.indexOf('  const navigateHistory = useCallback('))
  vm.runInNewContext(`(() => {
    const useCallback = callback => callback
    const editorStateRef = { current: { activePath: '/vault/active.md', dirty: true, raw: 'unsaved text' } }
    const appliedNoteRevisionRef = { current: {} }
    const noteLoadRequestRef = { current: 0 }
    const externalMissingPathRef = { current: '' }
    const tabId = 'synthetic'
    const paths = []
    const pending = []
    const errors = []
    const autosaves = []
    const normalizePath = path => path
    const noop = () => {}
    const captureVaultShellScope = () => ({})
    const readNoteForNavigation = path => new Promise(resolve => pending.push({ path, resolve }))
    const setActivePath = path => paths.push(path)
    const vaultEditsInFlight = new Map()
    const autoSaveVaultEdits = async (_, editor) => { autosaves.push(editor.raw); return { ok: true } }
    const parkedVaultDraftKey = noop, findVaultRecovery = async () => null
    const setLoading = noop, setSaveFailed = noop, storageSet = noop
    const setRawContent = noop, setSavedContent = noop, setEditMode = noop, setHeadingTarget = noop
    const setNavigation = noop, setContentsByPath = noop, setVaultIndexScope = noop
    const STORAGE_ACTIVE_PATH = '', fileKind = () => 'note', t = key => key
    const vaultContentCache = new Map(), vaultNoteIndex = new Map(), vaultNoteRevisions = new Map()
    const notifyError = error => errors.push(error)
    ${openNoteSource}
    globalThis.navigation = { openNote, pending, paths, errors, autosaves, editor: editorStateRef.current }
  })()`, sandbox)
  const nav = sandbox.navigation
  assert.equal(await nav.openNote('/vault/active.md'), true)
  assert.equal(nav.pending.length, 0, 'reopening a dirty note performs no disk read')
  nav.editor.dirty = false
  const interrupted = nav.openNote('/vault/interrupted.md')
  nav.editor.dirty = true
  nav.pending.shift().resolve({ content: 'disk', signature: 'new' })
  assert.equal(await interrupted, true, 'a draft started while a read is in flight does not block navigation')
  assert.equal(nav.autosaves.join(','), 'unsaved text', 'edits are autosaved when switching notes')
  assert.equal(nav.paths.shift(), '/vault/interrupted.md')
  nav.editor.dirty = false
  const firstRequest = nav.openNote('/vault/first.md')
  const latest = nav.openNote('/vault/latest.md')
  nav.pending.pop().resolve({ content: 'latest', signature: 'latest' })
  assert.equal(await latest, true)
  nav.pending.pop().resolve({ content: 'obsolete', signature: 'obsolete' })
  assert.equal(await firstRequest, false)
  assert.equal(nav.paths.join(','), '/vault/latest.md', 'a slower previous selection cannot replace the latest note')
  assert.equal(nav.errors.length, 0)
  const saveSource = source.slice(source.indexOf('  const save = useCallback('), source.indexOf('  const toggleEditing = useCallback('))
  vm.runInNewContext(`(() => {
    const useCallback = callback => callback
    const activePath = '/vault/conflict.md', rawContent = 'my edits', savedContent = 'old disk', tabId = 'synthetic'
    const loading = false, saving = false, dirty = true
    const editorStateRef = { current: { activePath, dirty: true, raw: rawContent } }
    const appliedNoteRevisionRef = { current: { path: activePath, signature: 'old' } }
    const updates = {}
    const captureVaultShellScope = () => ({})
    const autoSaveVaultEdits = async () => ({ ok: true, disk: { content: 'new disk', signature: 'new' }, scope: {} })
    const setRawContent = content => { updates.raw = content }
    const setSavedContent = content => { updates.saved = content }
    const setSaving = value => { updates.saving = value }
    const setSaveFailed = value => { updates.failed = value }
    const vaultContentCache = new Map(), navigationNoteCache = new Map()
    const notifyError = error => { throw error }
    ${saveSource}
    globalThis.conflictScenario = { save, updates }
  })()`, sandbox)
  assert.equal(await sandbox.conflictScenario.save(), true)
  assert.deepEqual({ ...sandbox.conflictScenario.updates }, { saving: false, raw: 'new disk', saved: 'new disk', failed: false })
  sandbox.flush()
  assert.doesNotMatch(persisted.join(''), /PRIVATE-NOTE|private|token-secret/)
  now += 8 * 86400000
  assert.equal(api.incidentSnapshot().length, 0)
  api.setContext({ storage: { set() { return Promise.reject(Error('quota')) } } })
  api.reportPluginError('note read failed', error)
  sandbox.flush()
  await new Promise(resolve => setImmediate(resolve))
  console.log('Vault View I/O and diagnostics: OK (save integrity, cleanup, cache revisions, log privacy/expiry/storage failure)')
  console.log('Navigation byte-read calls: cold long note=' + navigationReads + ', unchanged return=0; unchanged image detail return=0')
})().catch(error => { console.error(error); process.exitCode = 1 })
