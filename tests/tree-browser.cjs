const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

const hermesModules = path.resolve(__dirname, '../../../hermes-agent/apps/desktop')
const moduleRoot = process.env.VAULT_TEST_MODULE_ROOT || hermesModules
const modulePaths = [__dirname, moduleRoot]
function testModule(name, alternative) {
  try { return require(require.resolve(name, { paths: modulePaths })) }
  catch (error) {
    if (alternative && error.code === 'MODULE_NOT_FOUND') return testModule(alternative)
    throw error
  }
}
const esbuild = testModule('esbuild')
const { chromium } = process.env.PLAYWRIGHT_MODULE ? require(process.env.PLAYWRIGHT_MODULE) : testModule('playwright', '@playwright/test')
const reactDomDirectory = path.dirname(require.resolve('react-dom/client', { paths: modulePaths }))

;(async () => {
  const source = fs.readFileSync(process.env.VAULT_VIEW_ENTRY || path.join(__dirname, '..', 'plugin.js'), 'utf8')
  const fixture = `
    import { createRoot } from 'react-dom/client'
    import { useState as useFixtureState } from 'react'
    setVaultUiLanguage('en', false)
    const stylesElement = document.createElement('style')
    stylesElement.textContent = styles().props.children
    document.head.appendChild(stylesElement)
    document.documentElement.style.setProperty('--ui-accent', '#3069d4')
    const root = createRoot(document.getElementById('fixture'))
    const entries = [
      { type: 'dir', path: '/vault/Folder' },
      { type: 'file', path: '/vault/Folder/Nested/Needle.md' },
      ...Array.from({ length: 6000 }, (_, index) => ({
        type: 'file', path: '/vault/Note-' + String(index).padStart(4, '0') + '.md',
      })),
    ]
    window.actions = []
    window.renderExplorer = (options = {}) => root.render(jsx(FileTree, {
      vaultPath: '/vault', entries,
      onOpen: (path) => window.actions.push(['open', path]),
      onMoveEntry: (...detail) => window.actions.push(['move', ...detail]),
      onSelectDirectory: directory => { window.selectedFolder = directory },
      ...options,
    }))
    window.renderExplorer()
    const renderCreation = child => root.render(jsx('section', { className: 'ov-root synthetic-creation-pane',
      style: { width: '390px', height: '360px', marginLeft: '105px', marginTop: '35px', flex: 'none' },
      children: child }))
    window.renderNewMindMap = () => {
      host.request = async (_, { command }) => {
        window.actions.push(command.split(String.fromCharCode(10)).find(line => line.startsWith("cd -P '/vault/")))
        return { code: 0, stdout: 'created' }
      }
      renderCreation(jsx(NewMindMapDialog, {
        directory: window.selectedFolder || '/vault', vaultPath: '/vault', entries, onClose: window.renderExplorer,
        onCreated: path => { window.actions.push(path); window.renderExplorer() },
      }))
    }
    window.renderMoveEntry = () => root.render(jsx(MoveEntryDialog, {
      request: { kind: 'note', path: '/vault/Planning.md' },
      vaultPath: '/vault', entries, onClose: window.renderExplorer,
      onMove: directory => { window.actions.push(directory); window.renderExplorer(); return true },
    }))
    window.renderLoading = () => root.render(jsx(LoadingIndicator, { label: 'Loading vault' }))
    window.renderDiscard = () => root.render(jsx(DiscardVaultChangesDialog, {
      onCancel: () => { window.actions.push('cancel'); window.renderExplorer() },
      onDiscard: () => { window.actions.push('discard'); window.renderExplorer() },
    }))
    function CanvasHeaderFixture() {
      const [toolbar, setToolbar] = useFixtureState(null)
      const [content, setContent] = useFixtureState(JSON.stringify({
        nodes: [{ id: 'topic', type: 'text', text: 'Gateway card', x: 0, y: 0, width: 180, height: 90 }], edges: [],
      }))
      return jsxs('section', { children: [
        jsx('div', { className: 'ov-toolbar' }),
        toolbar,
        jsx('h3', { children: 'Gateway Canvas title' }),
        jsx('div', { style: { height: '240px' }, children: jsx(MemoCanvasDocumentView, {
          content, setToolbar, currentPath: '/vault/Map.canvas', vaultPath: '/vault',
          files: fixtureCanvasNotes, onChange: setContent,
        }) }),
      ] })
    }
    const fixtureCanvasNotes = ['/vault/Folder/Test.md']
    window.renderCanvasHeader = () => root.render(jsx(CanvasHeaderFixture, {}))
    window.renderDeliveredNote = () => {
      const file = {
        path: '/synthetic/export/Preview.md',
        resolveUrl: async () => {
          window.actions.push('resolved delivery')
          return 'data:text/markdown;base64,IyBEZWxpdmVyZWQgbm90ZQoKTm90ZSBjb250ZW50Lg=='
        },
      }
      host.state = {
        focusedStoredSessionId: { get: () => 'synthetic-chat' },
        focusedSessionId: { get: () => 'synthetic-runtime' },
      }
      host.getGateway = () => ({ sessionWire: 'canonical' })
      host.request = async () => { throw Object.assign(Error('permission_denied'), { code: 4003 }) }
      host.openWorkspace = function(id, options) {
        window.actions.push(options.surface)
        root.render(options.render())
        return () => {}
      }
      openVaultTab = () => { throw Error('opening a folder pane instead of the delivered note') }
      vaultTabs.set('old-empty-pane', { tabId: 'old-empty-pane', workspaceKey: 'global',
        path: '/synthetic/Notes/Preview.md', close() {} })
      pluginCtx = { storage: { get: async () => '/synthetic' },
        files: { folders: async () => [], requestFolder: () => { throw Error('unexpected folder request') } },
      }
      root.render(jsx(VaultToolMediaCard, { file, sessionId: 'synthetic-chat',
        result: { success: true, file: file.path, vault: 'synthetic', path: 'Notes/Preview.md' } }))
    }
    window.renderLocalVault = (remembered = false, awaitingGateway = false) => {
      const folder = { id: 'synthetic-grant', name: 'Synthetic vault', path: 'C:/Synthetic/Vault' }
      let board = JSON.stringify({
        nodes: [{ id: 'card', type: 'text', text: 'Synthetic card', x: 0, y: 0, width: 180, height: 90 }], edges: [],
      })
      pluginCtx = {
        storage: { get: async () => null, set: async () => {} },
        files: {
          folders: () => remembered ? Promise.resolve([folder]) : new Promise(resolve => { window.finishFolderLookup = () => resolve([]) }),
          requestFolder: async () => ({ ok: true, folder }),
          list: async (id, dir) => {
            if (id !== folder.id) throw new Error('Missing grant')
            return { ok: true, entries: dir ? [{ path: 'Notes/Example.md', name: 'Example.md' }, { path: 'Notes/Map.canvas', name: 'Map.canvas' }] :
              [{ path: 'Notes', name: 'Notes', isDirectory: true }] }
          },
          readText: async (id, name) => {
            if (id === folder.id && name === 'Notes/Map.canvas') return { ok: true, text: board }
            if (id !== folder.id || name !== 'Notes/Example.md') throw new Error('Invalid file request')
            return { ok: true, text: '# Example\\n\\n' + 'A long paragraph with #exemple. '.repeat(35).concat('\\n\\n').repeat(1600) }
          },
          writeText: async (id, name, text, options) => {
            board = text
            window.actions.push([id, name, JSON.parse(text), options])
            return { ok: true }
          },
        },
      }
      root.render(jsx(LocalVaultReader, { awaitingGateway, onSettings: () => {}, ...(remembered ? {
        configuredPath: '/mnt/c/Synthetic/Vault', initialPath: '/mnt/c/Synthetic/Vault/Notes/Example.md',
      } : {}) }, remembered ? 'remembered' : 'manual'))
    }
    window.renderCreateEntry = kind => renderCreation(jsx(CreateVaultEntryDialog, {
      entry: { kind, root: '/vault', directory: window.selectedFolder || '/vault' },
      entries, onClose: () => root.render(null),
      onCreate: async (value, directory) => {
        if (value === 'Refused') throw Error('Synthetic gateway refusal')
        window.actions.push([kind, value, directory]); return true
      },
    }, kind))
  `
  const build = await esbuild.build({
    stdin: { contents: source + '\n' + fixture, resolveDir: __dirname },
    bundle: true,
    write: false,
    format: 'iife',
    define: { 'process.env.NODE_ENV': '"production"' },
    plugins: [{
      name: 'synthetic-hermes-sdk',
      setup(plugin) {
        plugin.onResolve({ filter: /^(react(\/jsx-runtime)?|react-dom(\/client)?|scheduler)$/ }, args => {
          const paths = args.path === 'scheduler' ? [reactDomDirectory, ...modulePaths] : modulePaths
          return { path: require.resolve(args.path, { paths }) }
        })
        plugin.onResolve({ filter: /^@hermes\/plugin-sdk$/ }, () => ({ path: 'sdk', namespace: 'fixture' }))
        plugin.onLoad({ filter: /.*/, namespace: 'fixture' }, () => ({ contents: `
          export const host = {}, PALETTE_AREA = 'palette', COMPOSER_AREAS = {}
          export const captureGatewayFileDownload = undefined, ROUTES_AREA = undefined
          export const SIDEBAR_NAV_AREA = undefined, SIDEBAR_NAV_PREFS_AREA = undefined
          export const TRANSCRIPT_DIRECTIVE_AREA = undefined, TOOL_MEDIA_RENDERER_AREA = undefined
          export function Codicon() { return null }
          export function SandboxedFrame() { return null }
          export function usePluginI18n() { return (key) => key }
          export function useTheme() { return {} }
        ` }))
      },
    }],
  })
  const browser = await chromium.launch({ headless: true })
  try {
    const page = await browser.newPage()
    await page.setContent('<div id="fixture" style="display:flex;flex-direction:column;height:300px;width:260px"></div>')
    await page.addScriptTag({ content: build.outputFiles[0].text })
    const tree = page.locator('.ov-tree')
    const rows = tree.locator('.ov-tree-row')
    const first = tree.getByRole('button', { name: 'Note-0000', exact: true })
    const last = tree.getByRole('button', { name: 'Note-5999', exact: true })
    await first.waitFor()
    assert.ok(await rows.count() < 45, 'initial load mounts only the viewport and overscan')
    assert.equal(await last.count(), 0)

    await first.focus()
    await page.keyboard.press('End')
    await page.waitForFunction(() => document.activeElement.textContent === 'Note-5999')
    assert.ok(await rows.count() < 45, 'end-key navigation does not mount the intervening notes')
    await page.keyboard.press('Enter')
    assert.deepEqual(await page.evaluate(() => window.actions.pop()), ['open', '/vault/Note-5999.md'])
    await page.keyboard.press('Home')
    await page.waitForFunction(() => document.activeElement.textContent === 'Folder')

    const folder = tree.getByRole('button', { name: 'Folder', exact: true })
    await first.dragTo(folder)
    assert.deepEqual(await page.evaluate(() => window.actions.pop()), ['move', '/vault/Note-0000.md', 'note', '/vault/Folder'])

    const drag = await page.evaluateHandle(() => new DataTransfer())
    await first.dispatchEvent('dragstart', { dataTransfer: drag })
    await tree.evaluate(element => { element.scrollTop = element.scrollHeight })
    await last.waitFor()
    assert.equal(await first.count(), 1, 'the active drag survives scrolling its source out of view')
    await tree.evaluate(element => { element.scrollTop = 0 })
    await folder.dispatchEvent('dragover', { dataTransfer: drag })
    await folder.dispatchEvent('drop', { dataTransfer: drag })
    assert.deepEqual(await page.evaluate(() => window.actions.pop()), ['move', '/vault/Note-0000.md', 'note', '/vault/Folder'])
    await first.click({ button: 'right' })
    const menu = tree.locator('.ov-context-menu')
    await menu.waitFor()
    await page.keyboard.press('Escape')
    await menu.waitFor({ state: 'detached' })

    await page.evaluate(() => window.renderExplorer({ query: 'needle' }))
    const needle = tree.getByRole('button', { name: 'Needle', exact: true })
    await needle.waitFor()
    assert.equal(await rows.count(), 3, 'a matching nested note retains its ancestor folders')
    assert.equal(await folder.getAttribute('aria-expanded'), 'true')
    await needle.click()
    assert.deepEqual(await page.evaluate(() => window.actions.pop()), ['open', '/vault/Folder/Nested/Needle.md'])
    await page.evaluate(() => window.renderExplorer({ foldAction: { mode: 'expand', tick: 1 } }))
    await needle.waitFor()
    await page.evaluate(() => window.renderExplorer({ foldAction: { mode: 'collapse', tick: 2 } }))
    await needle.waitFor({ state: 'detached' })
    assert.equal(await folder.getAttribute('aria-expanded'), 'false')
    await page.evaluate(() => window.renderLocalVault())
    await page.getByRole('status').filter({ hasText: 'Loading vault' }).waitFor()
    for (const label of ['Vault View settings', 'Open a local vault folder']) {
      const command = page.getByRole('button', { name: label, exact: true })
      assert.equal((await command.textContent()).trim(), '')
    }
    await page.evaluate(() => window.finishFolderLookup())
    await page.getByRole('button', { name: 'Open a local vault folder' }).click()
    await page.getByRole('button', { name: /Notes/ }).click()
    await page.getByRole('button', { name: 'Example.md' }).click()
    assert.equal(await page.locator('.ov-local-reader .ov-md h1').textContent(), 'Example')
    const firstTag = page.locator('.ov-local-reader .ov-md-tag').first()
    assert.equal(await firstTag.textContent(), '#exemple')
    assert.notEqual(await firstTag.evaluate(node => getComputedStyle(node).backgroundColor), 'rgba(0, 0, 0, 0)')
    const mountedPages = await page.locator('.ov-local-reader .ov-reading-page').count()
    assert.ok(mountedPages > 0 && mountedPages < 8, 'about 1.8 MB of Markdown mounts only the first visible pages')
    await page.getByRole('button', { name: 'Refresh the vault' }).click()
    await page.getByRole('button', { name: 'Map.canvas' }).click()
    const toolbar = page.locator('.ov-canvas-editor-tools').first()
    await toolbar.waitFor()
    assert.ok(await toolbar.evaluate(element => {
      const shell = element.closest('.ov-canvas-shell').getBoundingClientRect()
      const tools = element.getBoundingClientRect()
      const board = element.parentElement.querySelector('.ov-canvas-viewport').getBoundingClientRect()
      const title = element.parentElement.querySelector('.ov-note-title-panel').getBoundingClientRect()
      return tools.top >= shell.top && tools.bottom <= title.top && title.bottom <= board.top && board.height > 0
    }), 'Canvas editing toolbar fits above the board without scrolling into clipped content')
    assert.ok(await toolbar.getByRole('button', { name: 'Edit selected card text' }).isEnabled())
    await page.getByRole('button', { name: 'Synthetic card' }).dblclick()
    const popover = page.locator('.ov-canvas-popover')
    await popover.waitFor()
    assert.equal(await popover.evaluate(element => element.closest('.ov-canvas-shell') !== null && getComputedStyle(element).position === 'absolute'), true)
    await page.keyboard.press('Escape')
    await popover.waitFor({ state: 'detached' })
    await page.getByRole('button', { name: 'Synthetic card' }).dblclick()
    await page.getByRole('textbox', { name: 'Edit selected card text' }).fill('**Edited** locally')
    await page.getByRole('button', { name: 'Apply' }).click()
    await toolbar.getByRole('button', { name: 'Save', exact: true }).click()
    const copy = await page.evaluate(() => window.actions.pop())
    assert.equal(copy[0], 'synthetic-grant')
    assert.equal(copy[1], 'Notes/Map.canvas')
    assert.equal(copy[2].nodes[0].text, '**Edited** locally')
    assert.equal(await page.locator('.ov-canvas-markdown strong').textContent(), 'Edited')
    assert.equal(copy[3]?.exclusive, undefined)
    await page.evaluate(() => { document.querySelector('#fixture').style.width = '760px' })
    await toolbar.getByRole('button', { name: 'Add a branch to the selected card' }).click()
    const branchForm = page.locator('.ov-canvas-branch')
    const sourceCard = page.getByRole('button', { name: 'Edited locally', exact: true })
    assert.ok((await branchForm.boundingBox()).x > (await sourceCard.boundingBox()).x + (await sourceCard.boundingBox()).width)
    assert.equal(await page.locator('.ov-canvas-guide').count(), 1)
    await page.getByRole('textbox', { name: 'Branch text' }).fill('Synthetic branch')
    await page.getByRole('button', { name: 'Apply' }).click()
    assert.equal(await page.getByRole('button', { name: 'Synthetic branch' }).count(), 1)
    const card = page.locator('.ov-canvas-card').filter({ has: page.getByRole('button', { name: 'Edited locally' }) })
    await card.hover()
    const grip = await card.getByRole('button', { name: 'Move card' }).boundingBox()
    await page.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2)
    await page.mouse.down()
    await page.mouse.move(grip.x + grip.width / 2 + 42, grip.y + grip.height / 2 + 36, { steps: 5 })
    await page.mouse.up()
    assert.equal(await page.getByRole('button', { name: 'Draw freehand' }).count(), 0)
    await card.getByRole('button', { name: 'Card color' }).click()
    const palette = page.getByRole('dialog', { name: 'Card color' })
    const targetBounds = await card.boundingBox()
    assert.ok((await palette.boundingBox()).y >= targetBounds.y + targetBounds.height, JSON.stringify({ palette: await palette.boundingBox(), card: targetBounds, shell: await page.locator('.ov-canvas-shell').boundingBox() }))
    await palette.getByRole('button', { name: 'Red' }).click()
    await page.getByRole('button', { name: 'Connection 1' }).press('Enter')
    await toolbar.getByRole('button', { name: 'Connection color' }).click()
    await page.getByRole('dialog', { name: 'Connection color' }).getByRole('button', { name: 'Purple' }).click()
    await card.getByRole('button', { name: 'Edited locally' }).click()
    await toolbar.getByRole('button', { name: 'Link an existing note' }).click()
    const insert = page.getByRole('dialog', { name: 'Link an existing note' })
    await insert.getByRole('button', { name: 'Parent folder' }).click()
    await insert.getByRole('button', { name: /Notes/ }).click()
    await insert.getByRole('button', { name: 'Example.md' }).click()
    await page.getByRole('button', { name: 'Synthetic branch', exact: true }).click()
    await toolbar.getByRole('button', { name: 'Connect to another card' }).click()
    await page.getByText('Select the destination card', { exact: true }).waitFor()
    await page.getByRole('button', { name: 'Notes/Example.md', exact: true }).click()
    assert.equal(await page.locator('.ov-canvas-edge-hit').count(), 3, 'linking the file card does not navigate away')
    await page.getByRole('button', { name: 'Notes/Example.md', exact: true }).click()
    await page.locator('.ov-local-reader .ov-md h1').waitFor()
    const actions = await page.evaluate(() => window.actions.splice(0))
    const [linkedWrite] = actions.filter(action => action[0] === 'synthetic-grant')
    assert.equal(actions.filter(action => action[0] === 'synthetic-grant').length, 1, 'leaving writes once')
    assert.equal(linkedWrite[1], 'Notes/Map.canvas', 'leaving saves the original Canvas')
    assert.equal(linkedWrite[2].nodes[0].x, copy[2].nodes[0].x + 42)
    assert.equal(linkedWrite[2].nodes[0].y, copy[2].nodes[0].y + 36)
    assert.equal(linkedWrite[2].nodes[0].color, '1')
    assert.equal(linkedWrite[2].edges[0].color, '6')
    assert.equal(linkedWrite[2].edges.length, 3)
    assert.equal(linkedWrite[2].edges.at(-1).fromNode, linkedWrite[2].nodes[1].id)
    assert.equal(linkedWrite[2].edges.at(-1).toNode, linkedWrite[2].nodes[2].id)
    assert.ok(linkedWrite[2].nodes[1].x > copy[2].nodes[0].x + copy[2].nodes[0].width)
    assert.equal(linkedWrite[2].nodes.at(-1).type, 'file')
    assert.equal(linkedWrite[2].nodes.at(-1).file, 'Notes/Example.md')
    await page.getByRole('button', { name: 'Parent folder' }).click()
    assert.equal(await page.locator('.ov-local-reader .ov-md h1').count(), 0)
    await page.evaluate(() => window.renderCanvasHeader())
    await page.getByRole('heading', { name: 'Gateway Canvas title' }).waitFor()
    const gatewayEdit = page.locator('#fixture .ov-formatbar').getByRole('button', { name: 'Edit selected card text' })
    assert.ok(await gatewayEdit.evaluate(button => {
      const title = button.closest('section').querySelector('h3')
      return button.getBoundingClientRect().bottom <= title.getBoundingClientRect().top
    }))
    await page.locator('#fixture .ov-formatbar').getByRole('button', { name: 'Link an existing note' }).click()
    await page.getByRole('dialog', { name: 'Link an existing note' }).getByRole('button', { name: 'Folder/Test.md' }).click()
    await page.getByRole('button', { name: 'Folder/Test.md', exact: true }).waitFor()
    await page.getByRole('button', { name: 'Gateway card' }).click()
    await page.locator('#fixture .ov-formatbar').getByRole('button', { name: 'Link an existing note' }).click()
    const replace = page.getByRole('dialog', { name: 'Link an existing note' })
    await replace.getByRole('checkbox', { name: 'Replace the selected card with this note' }).check()
    await replace.getByRole('button', { name: 'Folder/Test.md' }).click()
    assert.equal(await page.getByRole('button', { name: 'Gateway card' }).count(), 0)
    assert.equal(await page.getByRole('button', { name: 'Folder/Test.md', exact: true }).count(), 2)
    assert.equal(await page.locator('.ov-canvas-edge').count(), 1)
    await page.evaluate(() => window.renderLocalVault(true))
    await page.locator('.ov-local-reader .ov-md h1').waitFor()
    await page.evaluate(() => window.renderExplorer())
    await page.locator('.ov-tree').getByRole('button', { name: 'Folder', exact: true }).click()
    assert.equal(await page.evaluate(() => window.selectedFolder), '/vault/Folder')
    async function expectPaneCenter(dialog) {
      await dialog.waitFor()
      const position = await dialog.evaluate(element => {
        const pane = element.closest('.synthetic-creation-pane').getBoundingClientRect()
        const box = element.getBoundingClientRect()
        return { x: (box.left + box.right - pane.left - pane.right) / 2,
          y: (box.top + box.bottom - pane.top - pane.bottom) / 2 }
      })
      assert.ok(Math.abs(position.x) < 1 && Math.abs(position.y) < 1, JSON.stringify(position))
    }
    for (const [kind, label] of [['note', 'New note'], ['folder', 'New folder']]) {
      await page.evaluate(value => window.renderCreateEntry(value), kind)
      const dialog = page.getByRole('dialog', { name: label })
      await expectPaneCenter(dialog)
      const input = dialog.getByRole('textbox', { name: kind === 'note' ? 'Note name' : 'Folder name', exact: true })
      assert.equal(await input.inputValue(), '', 'the folder is never prefilled into the name')
      const location = dialog.getByText('Destination folder · Folder', { exact: true })
      await location.waitFor()
      if (kind === 'folder') {
        await location.click()
        await dialog.getByRole('textbox', { name: 'Find a folder' }).fill('vault root')
        await dialog.getByRole('button', { name: 'Vault root', exact: true }).click()
        await input.fill('Refused')
        await dialog.getByRole('button', { name: label }).click()
        await dialog.getByRole('alert').getByText('Synthetic gateway refusal').waitFor()
        assert.equal(await input.inputValue(), 'Refused')
      }
      await input.fill('Example')
      await dialog.getByRole('button', { name: label }).click()
      await dialog.waitFor({ state: 'detached' })
      assert.deepEqual(await page.evaluate(() => window.actions.pop()),
        [kind, 'Example', kind === 'note' ? '/vault/Folder' : '/vault'])
    }
    await page.evaluate(() => {
      document.documentElement.style.setProperty('--ui-bg-sidebar', '#16181b')
      document.documentElement.style.setProperty('--ui-text-primary', '#f1f3f4')
      window.renderNewMindMap()
    })
    const map = page.getByRole('dialog', { name: 'New mind map' })
    await expectPaneCenter(map)
    const beforeResize = await map.boundingBox()
    await page.locator('.synthetic-creation-pane').evaluate(pane => { pane.style.width = '285px' })
    await page.waitForFunction(() => {
      const pane = document.querySelector('.synthetic-creation-pane').getBoundingClientRect()
      const box = document.querySelector('.ov-create-dialog').getBoundingClientRect()
      return Math.abs(box.left + box.right - pane.left - pane.right) < 2
    })
    await expectPaneCenter(map)
    const afterResize = await map.boundingBox()
    assert.equal(afterResize.width, beforeResize.width)
    assert.equal(afterResize.height, beforeResize.height)
    assert.notEqual(afterResize.x, beforeResize.x)
    await map.getByText('Destination folder · Folder', { exact: true }).waitFor()
    await map.getByRole('textbox', { name: 'Central topic' }).fill('Synthetic map')
    await map.getByRole('button', { name: 'Create map' }).click()
    await map.waitFor({ state: 'detached' })
    assert.deepEqual(await page.evaluate(() => window.actions.splice(-2)),
      ["cd -P '/vault/Folder'", '/vault/Folder/Synthetic map.canvas'])
    await page.evaluate(() => window.renderMoveEntry())
    const move = page.getByRole('dialog', { name: 'Move to a folder' })
    const dialogColors = await move.evaluate(element => {
      const style = getComputedStyle(element)
      return [style.color, style.backgroundColor]
    })
    assert.deepEqual(dialogColors, ['rgb(241, 243, 244)', 'rgb(22, 24, 27)'])
    await move.getByRole('textbox', { name: 'Find a folder' }).fill('folder')
    await move.getByRole('button', { name: 'Folder', exact: true }).click()
    await move.getByRole('button', { name: 'Move', exact: true }).click()
    await move.waitFor({ state: 'detached' })
    assert.equal(await page.evaluate(() => window.actions.pop()), '/vault/Folder')
    await page.evaluate(() => window.renderLoading())
    const loader = page.getByRole('status', { name: 'Loading vault' }).locator('span')
    assert.equal(await loader.evaluate(element => getComputedStyle(element).animationName), 'ov-loading-spin')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    assert.equal(await loader.evaluate(element => getComputedStyle(element).animationName), 'none')
    const discardDialog = page.getByRole('dialog', { name: 'Discard changes' })
    await page.evaluate(() => window.renderDiscard())
    await discardDialog.getByRole('button', { name: 'Cancel', exact: true }).click()
    await discardDialog.waitFor({ state: 'detached' })
    assert.equal(await page.evaluate(() => window.actions.pop()), 'cancel')
    await page.evaluate(() => window.renderDiscard())
    await discardDialog.getByRole('button', { name: 'Discard changes', exact: true }).click()
    await discardDialog.waitFor({ state: 'detached' })
    assert.equal(await page.evaluate(() => window.actions.pop()), 'discard')
    await page.evaluate(() => window.renderDeliveredNote())
    const showNote = page.getByRole('button', { name: /Open in Vault View.*Preview.md/ })
    await showNote.waitFor()
    assert.equal(await page.evaluate(() => window.actions.includes('resolved delivery')), false)
    await showNote.click()
    await page.getByRole('heading', { name: 'Delivered note', exact: true }).waitFor()
    assert.equal(await page.getByText('Note content.').count(), 1)
    assert.equal(await page.getByText('Attached copy · read-only').count(), 1)
    assert.equal(await page.getByRole('button', { name: 'Open a local vault folder' }).count(), 0)
    assert.deepEqual(await page.evaluate(() => window.actions.slice(-2)), ['resolved delivery', 'tool-panel'])
    await page.clock.install()
    await page.evaluate(() => { window.finishFolderLookup = null; window.renderLocalVault(false, true) })
    const grant = page.getByText('Choose the configured vault folder', { exact: false })
    await page.waitForFunction(() => typeof window.finishFolderLookup === 'function')
    await page.evaluate(() => window.finishFolderLookup())
    await page.clock.runFor(1000)
    await page.getByRole('status').filter({ hasText: 'Loading vault' }).waitFor()
    assert.equal(await grant.count(), 0, 'missing grant is not requested while the gateway is starting')
    assert.equal(await page.locator('.ov-vault-loading-ring').evaluate(el => getComputedStyle(el).animationName), 'none', 'reduced motion applies to the new loader')
    await page.clock.runFor(7000)
    await grant.waitFor()
    console.log('Vault View browser explorer: OK (large tree, keyboard, drag/drop, Canvas, dark folders, reduced motion and discard)')
  } finally { await browser.close() }
})().catch(error => { console.error(error); process.exitCode = 1 })
