# Vault View in Hermes Bots group rooms

Apply `room-attachments.patch` at the root of the Hermes source checkout, then build Desktop using that checkout’s normal build process. The patch changes the bundled Hermes Bots plugin and its test. Enable Vault View 0.5.5 in that client. The agent half supplies the existing note-delivery tool.

The new action reads a committed Markdown attachment from the room that owns it. It appears when the room supports downloads and Vault View has registered its reader. The download action is also available. A text-only message containing a local path or a MEDIA marker does not create a room attachment.

## Verification

Run the following from the Hermes checkout:

```sh
git apply --check /path/to/room-attachments.patch
git apply /path/to/room-attachments.patch
cd apps/desktop
pnpm exec vitest run --project ui src/plugins/hermes-bots/canonical-group-attachments.test.tsx src/plugins/hermes-bots/canonical-group-download-lifetime.test.tsx src/plugins/hermes-bots/canonical-group-history.test.tsx
```

To check both shells, serve the patched Desktop renderer locally with `pnpm exec vite --host 127.0.0.1 --port 5187 --strictPort` from `apps/desktop`. In the plugins checkout run `node integrations/hermes-bots/check-shells.cjs`. The test uses Playwright and Edge, two empty browser contexts, the real attachment component, the Vault View source and a synthetic group download. Set `PLAYWRIGHT_MODULE` to an installed Playwright module or `VAULT_TEST_BROWSER` to another installed Chromium channel.
