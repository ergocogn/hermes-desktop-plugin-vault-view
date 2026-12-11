# Runtime libraries and compatibility

Vault View 0.6.0 separates the browser library adapter and the Markdown HTML policy into modules under `src/`. The build integrates them with the Desktop source in two byte-identical standalone entry points. Hermes supplies the SDK and React. The bundles need no network fetch, worker script, npm installation or separate renderer at runtime.

The disk loader resolves only `@hermes/plugin-sdk`, `react` and `react/jsx-runtime`. The catalog permits bundled libraries that respect the SDK boundaries. The 0.6.0 review used Hermes commit `e6c951e777655d43c590bb0da13aa87fc2275d1a`. The minimum Hermes version remains 0.21.5. [Desktop SDK](https://github.com/NousResearch/hermes-agent/blob/e6c951e777655d43c590bb0da13aa87fc2275d1a/apps/docs/content/en/developer-guide/desktop-plugin-sdk.md) · [Catalog policy and schema](https://github.com/NousResearch/hermes-agent/blob/e6c951e777655d43c590bb0da13aa87fc2275d1a/plugin-catalog/README.md)

## Selected components

| Component | License | Integration |
| --- | --- | --- |
| [TanStack Virtual Core 3.18.0](https://github.com/TanStack/virtual) | MIT | Windows large explorer lists by visible range. Small lists use their regular rows. The adapter uses host React hooks and keeps focused rows and drag sources mounted. |
| [DOMPurify 3.5.0](https://github.com/cure53/DOMPurify/tree/3.5.0) | Apache-2.0 selected from Apache-2.0 or MPL-2.0 | Sanitizes generated note and Canvas HTML at DOM sinks. An explicit tag and attribute policy preserves vault link and editor metadata. Local files and external links still go through Vault View's destination checks. External HTML previews retain the SDK SandboxedFrame. |

See [Third-party notices](THIRD-PARTY-NOTICES.txt) for the bundled license texts. The package lock pins the build inputs. [esbuild](https://esbuild.github.io/) is a build dependency.

## Other libraries evaluated

| Component | License | Decision for 0.6.0 |
| --- | --- | --- |
| [CodeMirror 6](https://codemirror.net/docs/guide/) and [Lezer Markdown](https://github.com/lezer-parser/markdown) | MIT | Browser bundling is feasible. Viewport rendering and incremental parsing suit the source editor. A migration needs tests for byte-exact source including BOM and CRLF, selection and undo, IME, formatting and draft recovery. |
| [Milkdown](https://github.com/Milkdown/milkdown) | MIT | Its visual editor uses ProseMirror and a Markdown schema. Replacing the editor requires a round-trip corpus for frontmatter, callouts, wikilinks, unsupported syntax and existing drafts. The current editor stays in this version. |
| [Lucide](https://github.com/lucide-icons/lucide) | ISC, with Feather attribution for inherited icons | Named icons can be bundled against host React. Hermes Codicon already covers the explorer and toolbar, so the version keeps the SDK icon set. |
| [FlexSearch](https://github.com/nextapps-de/flexsearch) and [MiniSearch](https://github.com/lucaong/minisearch) | Apache-2.0 and MIT | A local incremental index could help a large metadata catalog. A full-text index would first have to obtain note bytes through the gateway and would use additional memory. Current search keeps typo and accent matching and reads note contents only on demand. |
| [Sigma.js](https://github.com/jacomyal/sigma.js) and [Graphology](https://github.com/graphology/graphology) | MIT | A candidate for large relation graphs after WebGL resource use, keyboard navigation and teardown tests. The distinct JSON Canvas viewer remains in place. |
| [Remark/Rehype](https://github.com/remarkjs/remark-rehype) and [markdown-it](https://github.com/markdown-it/markdown-it) | MIT | Both can be prebundled. A replacement renderer needs adapters for vault links, callouts, embedded images, outline indexing and editing boundaries. This version makes the existing rendering path bounded for malformed links and adds a sanitizer. |
| [Shiki](https://shiki.style/guide/bundles) | MIT | The fine-grained bundle can include a fixed set of grammars and themes. Measure highlighting cost before adding it, and exercise the exact bundle in Hermes without dynamic component imports or network WASM. |
| [Obsidian API](https://github.com/obsidianmd/obsidian-api) | MIT | The exposed package contains TypeScript definitions for Obsidian's application runtime. Vault View can reuse the Markdown conventions and file formats. Its editor and metadata runtime depend on the Obsidian host. |

The filesystem transport is a separate performance constraint. Shell RPCs have a bounded response size. Vault View scopes scans and file revisions to the active gateway, coalesces identical scans and defers note indexing. SDK `ctx.files` fits folders granted on the Desktop machine. A REST adapter for gateways would require an enabled backend component and separate remote transport tests. [Desktop SDK file and REST APIs](https://github.com/NousResearch/hermes-agent/blob/e6c951e777655d43c590bb0da13aa87fc2275d1a/apps/docs/content/en/developer-guide/desktop-plugin-sdk.md)
