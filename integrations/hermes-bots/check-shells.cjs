// Run against the patched Desktop Vite renderer. Each shell gets an empty browser profile.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const origin = 'http://127.0.0.1:' + (process.env.VAULT_TEST_PORT || '5187')
const source = fs.readFileSync(path.join(__dirname, '../../plugin.js'), 'utf8')
const synthetic = '# Été\n\n<img src="https://example.invalid/test">'

async function check(browser, classic) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 960 } })
  try {
    await page.addInitScript(classic => localStorage.setItem('hermes.desktop.agentShell.v1', String(!classic)), classic)
    await page.goto(origin, { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('[data-slot="composer-root"]', { timeout: 90000, state: 'attached' })
    const modulePath = '/src/plugins/hermes-bots/canonical-group-attachments.tsx'
    const compiled = await (await page.request.get(origin + modulePath)).text()
    const reactUrl = compiled.match(/from "(\/[^"]*\/react\.js\?[^"]+)"/)[1]
    const module = source.replace(/^import .*$/gm, '')
    await page.route('**/vault-candidate.mjs', route => route.fulfill({ contentType: 'text/javascript',
      body: `import * as vaultTranscriptSdk from '/src/sdk/index.ts'
import React from '${reactUrl}'
const {host,PALETTE_AREA,COMPOSER_AREAS,Codicon,SandboxedFrame,usePluginI18n,useTheme}=vaultTranscriptSdk
const {useState,useEffect,useCallback,useMemo,useRef,memo}=React
const jsx=(type,props,key)=>React.createElement(type,{...props,key}), jsxs=jsx
${module}` }))
    const mode = await page.evaluate(async ({ reactUrl, modulePath, synthetic }) => {
      const { default: React } = await import(reactUrl)
      const { host } = await import('/src/sdk/index.ts')
      const { registry } = await import('/src/contrib/registry.ts')
      const { createPluginContext } = await import('/src/contrib/plugin.ts')
      const { CanonicalGroupAttachments } = await import(modulePath)
      const { default: candidate } = await import('/vault-candidate.mjs')
      candidate.register(createPluginContext('vault-view'))
      const binding = { connectionId: 'test-source', profile: 'test-profile', roomId: 'test-room' }
      const attachment = { event_id: 'event', attachment_id: 'file', kind: 'file', mime: 'text/markdown', name: 'Example.md' }
      const encoded = btoa(Array.from(new TextEncoder().encode(synthetic), byte => String.fromCharCode(byte)).join(''))
      const original = host.requestProfile.bind(host)
      host.requestProfile = (owner, method, params, ...rest) => {
        if (method !== 'groups.attachment.download') return original(owner, method, params, ...rest)
        if (owner.connectionId !== binding.connectionId || owner.targetProfile !== binding.profile ||
          params.room_id !== binding.roomId || params.event_id !== attachment.event_id || params.attachment_id !== attachment.attachment_id) throw Error('Wrong room attachment')
        window.roomReads++
        return Promise.resolve({ ...attachment, data_base64: encoded })
      }
      window.roomReads = 0
      const media = registry.getArea('transcript.toolMedia').find(c => c.source === 'plugin:vault-view')
      window.openSessionFixture = () => host.openWorkspace('test-session-note', { title: 'Session fixture',
        render: () => media.data.render({ file: { path: '/fixture/Example.md', resolveUrl: async () => 'data:text/markdown;base64,' + encoded },
          result: { success: true, path: 'Example.md', vault: 'Example', file: '/fixture/Example.md' }, sessionId: null, fallback: null }) })
      host.openWorkspace('test-group-note', { title: 'Group fixture', render: () =>
        React.createElement(CanonicalGroupAttachments, { binding, attachments: [attachment], readOnly: true, disabled: false }) })
      return !!document.querySelector('[data-portal-composer]')
    }, { reactUrl, modulePath, synthetic })
    assert.equal(mode, !classic, 'expected shell is mounted')
    assert.equal(await page.evaluate(() => window.roomReads), 0)
    // This offline fixture intentionally has no bootable inference gateway.
    const dismiss = page.getByRole('dialog').getByRole('button', { name: 'Close', exact: true })
    if (await dismiss.isVisible()) await dismiss.click()
    await page.getByRole('button', { name: 'Open in Vault View', exact: true }).click({ timeout: 20000 })
    await page.locator('pre').filter({ hasText: synthetic }).first().waitFor()
    assert.equal(await page.evaluate(() => window.roomReads), 1)
    await page.evaluate(() => { window.openSessionFixture() })
    await page.getByText('Read attached note', { exact: true }).click()
    await page.locator('details[open] pre').filter({ hasText: synthetic }).waitFor()
    assert.equal(await page.locator('img[src*="example.invalid"]').count(), 0)
    console.log((classic ? 'Classic' : 'Redesign') + ': group and session clicks passed')
  } finally { await page.close() }
}

;(async () => {
  const browser = await chromium.launch({ channel: process.env.VAULT_TEST_BROWSER || 'msedge' })
  try { for (const classic of [true, false]) await check(browser, classic) }
  finally { await browser.close() }
})().catch(error => { console.error(error); process.exitCode = 1 })
