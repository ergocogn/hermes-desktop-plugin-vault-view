# Contributing

Bug reports, ideas, and pull requests are welcome.

## Before opening an issue

Search existing issues and use a synthetic example whenever possible. Include the Vault View and Hermes Desktop versions, operating system, reproduction steps, and expected behavior. Remove note contents, personal paths, environment values, credentials, tokens, and client data from logs and screenshots.

## Pull requests

1. Keep the change focused.
2. Update tests and documentation when behavior changes.
3. Run `node --check plugin.js` and `node tests/run-tests.cjs`.
4. Test the change in Hermes Desktop.

Keep the Desktop half based only on public Hermes SDK capabilities. The optional agent half must register only its declared tool, use synthetic examples, and deliver note files only for explicit user-facing requests. Do not add machine-specific paths or automatic note-content sharing.

Contributions are licensed under the repository’s [MIT License](LICENSE).

## Development build

Edit the source in `src/`. From the plugin directory, run `npm ci` and `npm run build` before running the regression suites. Commit both generated entries when the source changes. `npm run check:build` verifies that the generated files match the source and are byte-identical. The distribution includes both entries and the third-party notices. Hermes loads the generated JavaScript directly.

The build uses pinned npm packages and embeds browser code in the plugin file. The plugin imports React and the SDK from Hermes. It uses the same module in both the standalone and catalog package layouts. See [Architecture decisions](ARCHITECTURE.md) and [third-party notices](THIRD-PARTY-NOTICES.txt).

## Regression checks

Use `node tests/verify.cjs` for the core regression suites, or `node tests/verify.cjs --browser` to also require the Playwright browser suite. Set `PLAYWRIGHT_MODULE` if using an existing Playwright installation. See [REVIEW-PROCESS.md](REVIEW-PROCESS.md) for the upstream rule review and official/manual checks not covered by this runner.

The explorer browser test uses React and ReactDOM to mount the plugin in the test page. It can resolve them from a sibling Hermes checkout, or from the project directory specified by `VAULT_TEST_MODULE_ROOT`. Run `npm ci` before the browser suite to provide the fixture's esbuild dependency.

On a POSIX filesystem, also run `python3 tests/portable-note.py`, `python3 tests/portable-races.py` and `node tests/transcript-note.cjs`. These use synthetic fixtures to verify delivery, path confinement during directory changes, special-file rejection and explicit conversation actions. `node tests/canvas-security.cjs` covers inert Canvas content and confined explicit navigation and is included in the core runner.

Run the focused suites in `tests/`: `file-bytes.cjs`, `io-diagnostics.cjs`, `progressive-reading.cjs`, `attachment-opening.cjs`, `image-preview.cjs`, `image-boundary.cjs` and `scan-isolation.cjs`. The browser suite `editor-browser.cjs` requires Playwright with Chromium; `PLAYWRIGHT_MODULE` may select an existing installation.

On Windows with WSL, run `wsl-read.cjs`, `wsl-image-preview.cjs` (ffmpeg/ffprobe required) and `wsl-scan.cjs`. The optional `gateway-opening.cjs` accepts `VAULT_APPROVAL_MODULE` pointing to the gateway policy module and checks classification without launching applications. All fixtures are synthetic.

Read [AGENTS.md](AGENTS.md) for AI-assisted contributions.

Run `node tests/catalog-policy.cjs` for SDK embedding, complete English/French locale bundles, imperative locale selection and independent agent-guidance/image privacy settings. The browser suite also verifies that blocked remote images make no request and preserve their Markdown source.
