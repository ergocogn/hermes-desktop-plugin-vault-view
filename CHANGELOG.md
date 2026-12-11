# Changelog

## 0.6.0 — 2026-12-11

- Disable agent note delivery by default. Set `VAULT_VIEW_ENABLE_NOTE_DELIVERY=1` on the gateway to opt in.

- Center the note, folder and mind map creation dialogs within the Vault View pane.

- Keep the animated vault loading state visible during gateway and conversation startup. Anchor Canvas tools to their cards, show a guide when adding a branch, and connect existing cards from the editing toolbar.

- Create notes, folders, and mind maps in the highlighted explorer folder by default. Show a searchable, themed destination list for creation and moving. Open new mind maps in the current pane.

- Choose the destination folder separately when creating a Markdown note. Create it exclusively in the selected vault folder, and show write errors in the form.

- Open the editable original when the focused conversation belongs to another profile on the same gateway connection. Route filesystem requests to the exact profile that owns the runtime session.

- Add an accent-colored loading indicator with reduced-motion support and an in-dialog themed folder list. Show loading text at startup and use icon-only local controls. Put Canvas editing actions on the second toolbar row, add card and connection colors, and keep linked note insertion and card movement.
- Automatically save edits when leaving edit mode, switching notes, or closing a note. The editor can discard changes since the last save. Failed writes keep a recovery copy.
- Update the visible workspace tab title when navigating to another note.
- Keep the note search as a single icon and place the note editing indicator under the formatting toolbar.
- Keep Canvas editing controls visible above the board in narrow panes. Double-click a text card or press F2 on it to edit its contents.
- Use matching toolbar toggles for the explorer and context columns. Remove the extra narrow explorer close button and the hide-note eye from the toolbar.
- Mirror the context-panel glyph for the explorer and use a pushpin for both the pin command and the pinned-note indicator.
- Open the delivered Markdown preview when the gateway refuses a note read. Avoid opening an empty folder pane for a note without a readable source.
- Reveal Vault View from the sidebar without hiding an existing pane. Reuse the granted local vault and restore the requested note when the gateway cannot run filesystem commands.
- Distinguish the Canvas note-link and color icons, add the palette directly to cards, and let the note picker replace a card without changing its connections.
- Save Markdown notes in place and stop creating visible conflict copies. Merge disjoint changes, and retain overlapping edits privately.
- Save the original Canvas on leaving in both local and gateway workspaces. Merge compatible external Canvas changes and retain overlapping edits for a retry.
- Show validated recent notes from cache, check disk revisions in the background, and maintain the existing workspace pane when selecting another note.
- Return from the rail to the preceding view without reopening the selected bot session. Put Refresh, New folder, New note and New mind map after the new-tab action.
- Reuse the granted local vault outside conversations and edit text cards or add branches in local Canvas files. Save local changes to an exclusive copy.
- Highlight tags with a tinted accent background and heavier text.
- Open Vault View in the redesigned Desktop tool panel and restore the focused discussion when opening from the navigation rail. Keep the navigation entry after Kanban in the plugin group.
- Offer read-only access to a folder granted through Hermes when the gateway has no active conversation. Browse folders and read local Markdown without a gateway session.
- Render the main display and formatting icons at a consistent size. Edit text cards and add branches to existing Canvas maps with conflict-checked saving.
- Keep the generated entry point below the legacy Desktop 512 KiB loading limit and check its default export.
- Toggle Vault View from the left navigation, restore the selected discussion, and keep one visible note search button. Use in-pane forms to create notes and folders. The explorer refresh preserves an empty tab, and the local reader can refresh its folder.
- Apply tag styling and progressive large-note rendering in the local reader. Keep previously rendered pages stable during incremental loading.

## 0.6.0 - 2026-12-10

- Combine vault folders and files in one inventory pass and share concurrent scans for the same vault and gateway session. Keep the current note and last successful inventory available during a temporary connection failure.
- Open notes without starting a vault-wide content read. Index backlinks, the graph and tag searches when needed. Space out retries for failed background reads and keep explicit note openings available.
- Reuse file revisions during note loading and keep unsaved edits when an external update or a late read reaches the active editor.
- Keep malformed links from blocking Markdown rendering. Preserve lists across progressive-reading page boundaries and reduce repeated work for large inventories.
- Render the visible rows of large file trees with TanStack Virtual Core. Keep file actions, search, folder expansion and keyboard access in the same explorer.
- Sanitize rendered note and Canvas Markdown with DOMPurify. Keep note source and the separate remote image setting intact.
- Build offline-capable, standalone Desktop artifacts from pinned dependencies. The installed plugin uses the public Hermes SDK and the host React instance.

## 0.5.5 - 2026-12-07

Miscellaneous fixes for large-note editing, preview performance and note search.

- Open Vault View from the left navigation below Kanban, or use the existing title-bar toggle.
- Read a delivered Markdown attachment in a supported Desktop transcript even when the live vault has no matching shell session.
- Open a committed Markdown attachment from a Bots group in a read-only pane on Desktop builds that include the companion Hermes Bots change.

- Prioritize exact note titles and match accents, reordered words and common typos in the picker. Skip background full-text reads when filename results already fill the picker.
- Batch draft recovery writes while typing and avoid cloning the active Markdown block for each visual edit.
- Load the side-by-side Markdown preview in sections and keep revealed sections visible while typing.
- Speed up Markdown rendering in long paragraphs with many tags or inline code spans. Dollar signs in inline code now display literally.
- Keep background indexing from reparsing outgoing links in the open note or serializing unchanged tab snapshots.

## 0.5.4 - 2026-12-04

- Distinguish internal notes, local HTML pages and external links in reading mode and in the contextual Links list. Open HTML in an isolated tab and offer to open the original HTML file when a page requires its original location.

## 0.5.3 - 2026-12-04

- Restore vault validation, scanning and reading on session-scoped gateways. Distinguish a missing Obsidian marker from connection, execution and response failures.
- Create a JSON Canvas mind map with a central topic and optional branches from the explorer, folder menu or empty workspace. Open the new file without replacing an existing file.

## 0.5.2 - 2026-11-15

- Put the explorer toggle on the left and the context-panel toggle on the right.
- Restore the first Vault View tab beside the conversation before grouping other tabs with it; avoid anchoring to a suspended pane.
- Add a localized note action on deep-link cards that shows Open in Vault View while the note is closed or masked and Hide note while it is open. Reopening a note restores or focuses its existing tab and preserves drafts. Unsupported file cards keep the native fallback.

## 0.5.1

- Add optional agent-side Markdown delivery through standard Hermes MEDIA attachments. Desktop upgrades the card to Download / Open in Vault View; other clients retain the host's native file card.
- Create unique private snapshots with exact source bytes and complete whitespace-safe transport filenames. Display the original note name in Vault View.
- Use the configured Desktop vault root, with WIKI_PATH as the agent-only fallback.
- Return English/French instructions to emit the attachment once, without an additional legacy directive or Obsidian link. No other skill or extension is modified.
- Bind agent bridge commands to the originating conversation and reject stale context rather than opening a note in another workspace.
- Validate relative Markdown paths, canonical containment, focused conversation and changed vault context. Anchor delivery reads to opened directory descriptors; reject directory symlink substitutions and non-regular files without blocking.
- Keep legacy vault-note directives available for Desktop-only navigation, with a fresh-tab action that preserves other drafts.
- Add read-only JSON Canvas viewing with confined note navigation, explicit external links, zoom and viewport-based rendering.
- Add synthetic coverage for portable delivery, directory/FIFO races, conversation actions, retained drafts and inert Canvas content.
- Require a Unix filesystem gateway. Optional SDK card APIs are feature-detected; unsupported or disabled renderers retain the host's native file card. See RELEASE-REVIEW.md for validation evidence and native test limitations.

## 0.5.0

### Added

- Quote an explicit note selection into the active Hermes conversation from the toolbar or the note-only context menu. The user action inserts a Markdown block quote and never persists the selection.
- Optional per-conversation workspaces, disabled by default, with independent open/closed tabs, active note, navigation, editor mode, previews and unsaved drafts. Multiple pinned tabs remain visible across conversations.
- A localized empty-workspace card with direct create/open actions.

### Changed

- Let the main and formatting toolbars wrap at narrow container widths, improve long-path wrapping, and harmonize themed buttons, menus, focus states and empty cards without changing the three-column layout.
- Add versioned workspace storage and migrate legacy tab state without modifying note files or attachments.

## 0.4.8 - 2026-10-04

### Fixed

- Remove observation and rewriting of Hermes transcript nodes, stop inspecting the host tab strip, and use the public workspace visibility API for Vault View tabs.
- Scope the remote-image preference update to Vault View roots and localize the remaining code-copy, callout, link, image and agent-context text in English and French.
- Keep the direct-install and package entry points identical. No vault note migration or automatic content sharing is introduced.

## 0.4.7 - 2026-09-28

### Security and privacy

- Replace the raw Electron webview with the public SDK SandboxedFrame and its default opaque-origin sandbox. Embedded pages do not share the Hermes preview partition. Some sites refuse embedding; the external browser action remains available. Guest navigation history is not accessible across origins, so unavailable Back/Forward actions are removed.
- Add a separate opt-in setting for relevant-request agent navigation guidance, disabled by default. Disabling it removes stale guidance attachments without removing user attachments or enabling note sharing. Guidance follows the selected language and Hermes locale.
- Block remote note images by default. An explicit setting permits their requests with no referrer; switching it off removes existing remote sources. Markdown image references and local previews remain intact.

### Fixed

- Route errors, notifications, prompts, confirmations, bridge messages, image controls, callout labels and formatting defaults through complete English/French locale bundles. Imperative calls follow the Hermes locale in automatic mode.
- Require Hermes >=0.21.5 in plugin and catalog metadata. List Linux and macOS transport platforms explicitly; Windows Desktop requires a WSL-hosted Unix backend rather than a native Windows gateway.
- Keep both plugin entry points and package version synchronized. Add regression checks for SDK embedding, independent privacy controls, language switching and remote-image network behavior.

## 0.4.6 - 2026-09-27


### Fixed

- Isolate concurrent vault scans with private unique temporary manifests, bounded page reads and cleanup after failures. Preserve the published image allow-list, canonical containment checks and scans that do not follow symbolic links. Remove stale active-note metadata when agent sharing is disabled, and avoid collisions between concurrent bridge writes.
- Temporarily hide direct Obsidian opening from the note toolbar and context menu because reliable Desktop protocol dispatch remains unresolved. Copy-link and file-reveal actions remain available.
- Use platform association handlers for external attachments when available. Remove PowerShell scripts (both encoded and ordinary execution are rejected by the desktop gateway), use direct Explorer arguments for reveal fallback, and test generated commands against the installed gateway classifier. Use platform URI openers on macOS/Linux; remove silent background shell launches and installation-path assumptions.
- Reject shell RPC error envelopes; neutralize executable Markdown link schemes and unsupported external image schemes while preserving their source text.
- Reuse revision-checked note contents and cached Markdown rendering when navigating back to notes. Keep bounded LRU caches for generated previews and original image details, show known previews immediately during validation, and prioritize visible file reads over new background indexing work.
- Remove redundant saved/modified title icons; retain only saving progress and failure feedback beside the note title.
- Clicking a tag in the bottom strip searches matching notes instead of modifying the note. The note picker accepts case-insensitive `#tag` queries and nested tags; insertion remains in the editing toolbar.
- Share asynchronous ffmpeg discovery between concurrent preview requests. Previously later images could see an unfinished probe as unavailable and read/cache the original instead. Retry negative discovery and cached original fallback after 30 seconds.
- Place saving progress and failure feedback as accessible icons at the top right of the note title. Use icons with tooltips for image detail zoom/close controls.
- Fall back to the host file explorer when attachment launching fails. Use mapped native paths for Windows/WSL, the macOS opener on Darwin, and the Linux opener otherwise; report failure only if both opening and revealing fail.
- Make note tags use the theme accent, show inline and frontmatter tags in the bottom strip, and let users insert a tag through the formatting toolbar .
- Give the right outline/links panel the theme sidebar background and a separating border.
- Reuse serialized unchanged editor groups instead of cloning every block on each input; avoid layout reads for ordinary active-block text, repeated tab-state writes and repeated file-tree/right-panel renders while typing.
- Keep headings, emphasis and code styled while their Markdown source is active, with muted syntax markers and tags. Preserve the caret while updating the active block.
- Move the note's tag strip below its body and align note/title padding to the available width, without a fixed 760-pixel reading column.
- Show sidebar buttons as pressed toggles and retain the right-sidebar close button so it can also be hidden in narrow layouts.
- Open Windows attachments through the default file association rather than a file URL; report launch failures. macOS/Linux use the platform opener when needed.
- Move the historical UTF-8 alignment regression helper out of production code into a test fixture.
- Preserve every byte across read boundaries. Recover from altered or incomplete base64 responses using bounded hexadecimal reads, and reject files changed during a read.
- Verify the exact staged note content before atomic replacement; retain a recovery copy when saving a file previously decoded with invalid UTF-8.
- Revalidate image cache entries against disk revisions, bound cache memory, retry failed images on click, and discover bundled ffmpeg without a machine-specific path. Large originals remain readable when thumbnails are unavailable.
- Render a different note even when its text matches the preceding note, so relative links and images resolve against the correct path.

### Added

- Public AI contribution guide, bilingual release documentation, catalog banner and metadata-only Desktop packaging. Root and catalog entry points are byte-identical.

- Preview compatible image/text/code attachments inside a plugin workspace on file-tree click. Add explicit preview and external-application actions to the attachment context menu. Unsupported files or unavailable workspace APIs retain association/explorer fallback. HTML/code previews remain inert source text.
- Undo and redo icon actions in the editing toolbar, using the browser editing history.
- Reassert retained note panes after a Hermes conversation change through the public session-state subscription, preserving pane IDs and respecting explicitly hidden Vault View panels.
- Generate previews for all local raster images when ffmpeg is available, load images near the viewport, and limit concurrent preview reads to two. SVGs remain vector images and external images use browser lazy loading.
- Open an image detail dialog from reading or visual editing, retaining the preview while loading the original separately. Include fit/100% viewing, Escape/close, and cancellation when the dialog closes. Image double-clicks no longer enter note editing.
- Preserve the original Markdown of unchanged editor blocks, including line endings, list and emphasis markers; serialize only changed groups of blocks.
- Remember reading position and loaded sections per tab across remounts, with at most 32 note positions per tab.
- Compare the draft and disk version after a save conflict, copy the current draft, continue editing, or explicitly confirm reloading the disk version.
- Bound raw note caching to approximately 16 MiB while retaining compact link/tag summaries for the graph. Index refreshes check revisions before rereading content.
- Skip full editor parsing for typing echoes, cancel obsolete note loads, and pause disk polling in inactive/hidden tabs. Unchanged notes progressively reduce polling frequency.
- Progressive visual reading for long notes: load sections automatically near the end of the viewport, use “Load more”, or display the entire note. Outline navigation reveals the target section and Ctrl/Cmd+F reveals all sections. Markdown blocks remain intact; editing and saving always use the complete source.
- Let the browser defer rendering off-screen reading sections while retaining the loaded DOM and full note source.
- Reveal Markdown markers in the active heading, paragraph, list or quote while editing. Formatting actions work on that visible source; complex widgets keep their existing editing behavior.
- Note header save status and a collapsible list of simple frontmatter properties.
- A private failure log in settings, with repeated incidents grouped, seven-day retention, diagnostic copying and clearing. Exports contain no note content, names, paths or exception messages.

### Compatibility

- Uses the existing Hermes SDK and shell gateway; no Hermes upgrade or new backend is required. Unix/WSL shell utilities remain required by the plugin. Large-image fallback without ffmpeg can be slower.
- Automated browser, integrity, cache and synthetic WSL integration checks pass. Native macOS/Windows launch validation remains incomplete; external opening depends on the host/backend configuration. Direct Obsidian opening is hidden.


## 0.4.5 - 2026-09-19

### Fixed

- Use explicit macOS and Linux command variants when checking file revisions and resolving canonical image paths, so normal note reads and local image hydration work on both supported platforms.
- Avoid GNU-only option separators in chunked file reads.

## 0.4.4 - 2026-09-18

### Security

- Keep local image resolution and reads inside the selected vault. Unresolved or traversal references are no longer emitted as readable local paths, canonical paths are checked again before reading, and asset scans no longer follow symbolic links.

## 0.4.3 - 2026-09-10

First public-ready release of Vault View.

### Highlights

- Search, read, create, edit, rename, move, and delete Markdown notes from Hermes Desktop.
- Navigate through wikilinks, backlinks, outlines, tags, folders, and the vault graph.
- Open several notes in tabs with independent Back and Forward history.
- Work with the Obsidian CLI integration already configured for the Hermes agent.
- Automatically detect the configured vault and external note changes.
- English and French interface with Hermes Desktop language following.
- Local-first design with note-content sharing disabled by default.
