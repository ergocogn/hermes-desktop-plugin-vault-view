# Vault View

![Vault View — Markdown, images and links in Hermes Desktop](assets/banner.png)

**Your Obsidian-compatible vault, directly inside Hermes Desktop.**

[English](README.md) · [Français](README.fr.md)

**Version v0.6.0.**

Vault View coalesces simultaneous scans, keeps notes visible through brief gateway failures, and reads vault-wide metadata only when a feature needs it. Large explorers render the visible rows, and note previews sanitize HTML while retaining the original Markdown. The editor batches draft recovery writes, and the note picker tolerates typos in titles.

In a supported Desktop transcript, **Read attached note** displays the bot's delivered Markdown copy when the chat cannot open the live vault. With the companion Hermes Bots change, **Open in Vault View** appears beside **Download** on a group’s Markdown attachment and opens its shared copy in a read-only pane.
[![Install in Hermes Desktop](https://img.shields.io/badge/Install%20in-Hermes%20Desktop-2563eb)](hermes://plugin/install?repo=ergocogn/hermes-desktop-plugin-vault-view)


Vault View brings your Markdown knowledge base into the conversation. Find a note, ask Hermes to create or update it, follow its links, and keep several notes open in a workspace designed for a vault—not a generic file preview.

## Reading links in 0.5.4

Click an underlined note link to navigate inside the vault. **HTML** opens a local page in an isolated Hermes tab. **↗** marks an external link. The left panel is the file explorer. Open **Links** in the right panel for a list of targets and their types.

Self-contained HTML and local classic scripts and stylesheets in the page folder can be previewed. A page that requires its original origin offers **Open original HTML file**. The preview keeps the page’s content security policy.

## Previous changes in 0.5.3

- Validate and scan the vault through the active gateway session. Connection failures retain the last inventory and open note.
- Choose **New mind map** in the explorer or a folder menu. Enter the central topic, optional branches (one per line), and destination folder. Vault View opens the resulting Obsidian-compatible `.canvas` file. Open it in Obsidian to edit its cards and connections later.

## Previous changes in 0.5.2

- Put the explorer control on the left and the context-panel control on the right.
- Restore Vault View beside the conversation when its tabs return, without anchoring to a suspended pane.
- Use one deep-link note action: **Open in Vault View** while the note is closed or masked, **Hide note** while it is open. Opening again reuses the note tab and preserves drafts.

## Previous changes in 0.5.1

- Add the public SDK `::vault-note{vault="MyVault" path="Notes/Review été.md"}` action to new assistant messages. The Markdown file card offers **Download** and a note action that switches between **Open in Vault View** and **Hide note**. Opening selects an existing tab for that note or creates one without replacing or saving another draft; downloading saves the validated source file through Hermes when its SDK download action is available.
- Validate the configured vault, relative Markdown path, canonical containment and focused conversation; refuse stale context, missing files and escaping symlinks. No external protocol or core-policy changes.
- Keep workspace behavior and add read-only JSON Canvas viewing. The tested Windows Desktop / Unix gateway combination supports the new file card; other native host/backend combinations remain unverified.
- See [CHAT-NOTES.md](CHAT-NOTES.md) for activation, compatibility and native acceptance. The standard Preview/Download card serves files, not Vault View navigation, and does not repair a client/backend path mismatch.

## Portable note delivery

Agent-side note delivery is disabled by default. On a trusted gateway, set `VAULT_VIEW_ENABLE_NOTE_DELIVERY=1` for the gateway process and restart it to opt in. Enable it only if all callers of that agent may request vault attachments. Each delivery creates a private cached copy under the Hermes document cache lifecycle.

The optional agent-side `vault_view_present_note` tool prepares an existing Markdown note as a standard Hermes `MEDIA:` file attachment when the user explicitly asks to see or download it. Android and other clients keep their normal file card. If the agent and Desktop halves are installed together as one enabled package, Vault View replaces the Desktop card with **Download** and **Open in Vault View**. A direct Desktop-only installation continues to support the older `::vault-note` action but cannot claim the tool's file card. The Desktop plugin shares its configured vault root with the agent tool through a private gateway-side file. For an agent-only install, `WIKI_PATH` remains available as a fallback. See [CHAT-NOTES.md](CHAT-NOTES.md).

An `obsidian://` link is not a Hermes file attachment: Desktop may block it, and another device may resolve it to a different target. It creates neither the Vault View buttons nor native preview/download. The expected card requires the agent to emit the `MEDIA:` tag returned by the enabled tool.

A `::vault-note` directive alone is a Desktop card, not a file attachment. After enabling the agent tool, use a new conversation or reload the tools in the existing one before requesting a portable file card.

For portable delivery, include the returned MEDIA tag exactly once and do not add a `::vault-note` directive. Desktop already upgrades that attachment into the Vault View card; the extra directive creates a duplicate card on Desktop and raw text on other clients. Vault View does not install or modify an Obsidian skill or another extension.

Explicit file delivery creates a private snapshot under Hermes's document cache, retaining the exact bytes. Its download filename contains the complete title with hyphens between words and ASCII transliteration, avoiding MEDIA clients that truncate paths at whitespace. Vault View still displays the original note name. The source note is unchanged. A unique attachment path lets Hermes identify Vault View as its producer even after another tool searched for the source note. Snapshots remain available for conversation attachments under the host cache lifecycle; notes over 32 MiB are rejected.

Agent navigation commands now carry their originating conversation. If you switch conversations before a command arrives, Vault View rejects it instead of opening the note in the active conversation. Older commands without a conversation identifier are also rejected; request the note again from its original conversation.

## Previous changes in 0.4.8

- Keep the plugin inside its own UI root: remove Hermes transcript and tab-strip DOM access. Workspace tab selection uses the public SDK visibility atom.
- Complete English and French labels for code copying, callouts, links, images and agent context.
- Keep remote-image updates inside Vault View and preserve the plugin's direct-install entry point.

## Previous changes in 0.4.7

- SDK-sandboxed web previews, with Hermes >=0.21.5 required.
- Separate agent navigation guidance and remote-image settings, both off by default.
- Complete English/French errors, dialogs, bridge messages and formatting defaults.

- Reliable chunked reading and verified saves for long notes.
- Faster navigation with bounded, revision-aware caches. Visual reading and the side-by-side Markdown preview load long notes in sections. The preview keeps revealed sections while you type, and the editor retains the full source.
- Live Markdown styling, source preservation, tag search and responsive sidebars.
- In the note picker, enter title words in any order. Search accepts word prefixes, ignores accents and allows one typo per query word of four or more characters, including a swapped pair of adjacent letters.
- Lazy image previews, a detail viewer, and image/text/code attachment previews.
- Optional conversation-specific workspaces, pinned tabs, editing undo/redo and private incident diagnostics.

Raster thumbnails use ffmpeg when available; original images remain available as a fallback. The filesystem transport requires Unix/WSL shell utilities. Direct Obsidian opening is temporarily hidden; external application opening depends on the host/backend configuration. Native Windows/macOS launch validation remains incomplete.

See [CHANGELOG.md](CHANGELOG.md) for the complete changes and [AGENTS.md](AGENTS.md) for the public AI contribution guide.

## Find. Create. Navigate.

| Search the vault | Create and edit | Explore connections |
| --- | --- | --- |
| Search notes, browse folders, filter tags, and inspect links. | Write directly or ask Hermes to work through its configured Obsidian CLI. | Follow wikilinks, use Back and Forward, open tabs, or jump through the graph. |


## Features

- Visual reading and Markdown editing
- Note and folder creation, renaming, moving, and deletion
- Search, explorer, outline, tags, backlinks, outgoing links, and vault graph
- Wikilinks, Obsidian callouts, and local images
- Multiple tabs with independent navigation history
- Explicitly quote a selected note passage into the active conversation
- Optional per-conversation workspaces (off by default), with multiple globally pinned tabs
- Responsive toolbars that wrap to the actual Vault View container width
- Automatic refresh after changes made by Hermes, Obsidian CLI, or another editor
- Light and dark Hermes theme support
- English, French, or automatic Hermes Desktop language selection
- Icon-first controls with localized labels and tooltips

Opening an attached note displays the original when the gateway can read it, or opens the delivered copy read-only in the side panel when it cannot. The left navigation entry reveals Vault View beside the conversation. When the gateway cannot provide filesystem access, Vault View can read the configured vault through a Hermes Desktop folder grant. Grant the folder once using the folder icon if it is not already authorized. The left toolbar button shows or hides the explorer; the right toolbar button controls the context panel. A deep-link card shows **Open in Vault View** when the note is closed or masked, and **Hide note** in the same place when it is open. Hiding retains open tabs and unsaved drafts; reopening restores or focuses the existing tab.

## How it works with Hermes

The Hermes agent keeps using its existing Obsidian CLI integration for note operations. Vault View provides the user-facing display and replaces the generic preview for Obsidian-related work. It can show one note, open several notes at once, or stay hidden for background-only operations.

The root `plugin.js` remains the standalone entry point. `plugin.yaml` contains catalog metadata only; `desktop/plugin.js` is an identical Desktop entry point for catalog installation. There is no Python component, Agent tool, or runtime dependency added.

## Installation

The distribution includes a standalone Hermes Desktop entry point with its browser libraries bundled. Desktop-only installation requires no build tools or npm dependencies. The unified package also includes the optional Python agent tool.

### One-click installation

Use **Install in Hermes Desktop** to install the version available from the public repository. Use the manual steps below for a distribution archive.

[**Install Vault View in Hermes Desktop**](hermes://plugin/install?repo=ergocogn/hermes-desktop-plugin-vault-view)

Hermes asks for confirmation before installing. If the link is not available in your Hermes Desktop version, use the manual installation below.

### Manual installation

1. Extract the `vault-view` folder from the distribution archive into the active Hermes Desktop plugin directory.
2. Confirm that the entry point is `$HERMES_HOME/desktop-plugins/vault-view/plugin.js`.
3. Reload Desktop Plugins in Hermes Settings.
4. Enable **Vault View**.

Use the plugin directory shown by Hermes Desktop. The Desktop application and its backend may use different locations, especially with WSL or a virtual machine.

## Configuration

In redesigned Hermes Desktop, the Vault View navigation item opens the tool panel beside Overview. If the filesystem gateway needs a conversation, **Open a local vault folder** lets you browse folders and read source Markdown from a folder granted through Hermes. The Desktop machine, including any filesystem locations visible to its file picker, supplies this read-only view.

Hover over, focus, or select a Canvas card for its edit, branch and move icons. Double-click a text card or press **F2** to edit in a popover beside it. Drag the move icon or use its arrow keys. The editing toolbar on the second row above the title offers edit, branch, insert-note and color actions for the selection. Select a connection to change its color there. Use the chain icon to link an existing note. The picker adds a connected card by default. Select the replacement option to reuse the selected card and its connections. The palette icon is available in the editing toolbar and on the card. Its palette opens beside the card, below it where space permits. Use **Connect to another card** and then select the destination to add a connection. Branches appear to the right of the source card. Text cards render Markdown using the Vault View preview. Vault View saves Canvas edits to the original file when you leave it. If another editor changed the file, Vault View merges compatible changes. Overlapping edits are retained for a retry.

Vault View saves automatically when you leave edit mode, switch notes, or close the note tab. Use **Discard changes** in the editing toolbar to revert to the last saved version before leaving. If the file changed externally, Vault View merges disjoint edits into the original note. Overlapping edits stay in private storage for a later retry. If a write fails, Vault View keeps the edits and retries when you reopen the note. Returning to a recently opened note can display it from cache while Vault View checks its revision.

On a session-scoped Hermes gateway, select an active conversation on the connected gateway before validating the vault. Enter the absolute Unix path as seen by that gateway. Vault View checks its `.obsidian` directory and reports connection, command and response errors separately. A failed inventory preserves the last listing and open note.

Vault View automatically looks for the vault already configured through Hermes `WIKI_PATH`. If no valid `.obsidian` vault is found, select its root in the settings panel.

The language setting offers **Follow Hermes Desktop**, **English**, and **Français**. The same panel controls tab restoration, optional per-conversation workspaces, panel layout, optional active-note metadata sharing, agent navigation guidance and remote images. Per-conversation workspaces are off by default; when enabled, each conversation retains its own open/closed tabs and drafts, while pinned tabs remain visible everywhere. All sharing/network options are independent and disabled by default.

Selecting text inside a note enables the quote action in the top toolbar and adds **Copy selection** and **Quote selection in the conversation** to the note context menu. Quoting is always an explicit user action, targets the currently active Hermes conversation, and does not store the selection.

## Privacy

- Vault files stay on the configured local filesystem.
- No token, credential, personal path, or vault content is embedded in the plugin.
- Full note content is never attached to the agent automatically.
- Optional active-note sharing is disabled by default and sends only lightweight metadata.
- Remote images remain blocked unless explicitly enabled; enabling them sends requests to their providers without a referrer. Explicitly opening a web link contacts its website through the SDK sandbox or external browser.
- Navigation guidance is an independent opt-in and is localized.
- The vault path is stored in Vault View's private local plugin storage and a private gateway-side setting used by its optional delivery tool. Explicit delivery creates a retained file snapshot in the host document cache. These local data are not included in the package.


## Compatibility

- Hermes Desktop >=0.21.5 with Desktop Plugin support
- A local Markdown vault compatible with Obsidian
- Linux or macOS Unix transport. Windows Desktop can use a WSL-hosted Unix backend; native Windows gateways are not supported by the POSIX file transport.

## Support and contributions

Use [GitHub Issues](https://github.com/ergocogn/hermes-desktop-plugin-vault-view/issues) for support, bugs, and feature requests. See [CONTRIBUTING.md](CONTRIBUTING.md), [SUPPORT.md](SUPPORT.md), and [SECURITY.md](SECURITY.md) before sharing logs or screenshots.

## Independent project

Vault View is an independent community project by ergoCogn sàrl. It is not affiliated with, sponsored by, or endorsed by Dynalist Inc., the maker of Obsidian, or by Nous Research, the maintainer of Hermes. Product names are used only to describe compatibility.

## License

[MIT](LICENSE) © 2026 ergoCogn sàrl
