# Vault View 0.6.0 release review

Reviewed on 2026-12-11 against Hermes upstream commit `818cc18b4afd14c98ef3260b5214fb0e74137b47`. Review covered the Desktop SDK, catalog policy and schema, source inventory, release assets and dependency notices.

- Desktop filesystem reads and writes use the public Hermes gateway transport or folder grants. Markdown sanitization, default SandboxedFrame containment and separate default-off remote-image and agent-guidance settings apply. Explicit image loads and external navigation can contact their respective destinations.
- Portable delivery is disabled by default. When explicitly enabled on a trusted gateway, it reads a contained vault-relative Markdown file and stages a copy in the Hermes document cache. Treat all callers of that agent as authorized to request vault attachments before enabling delivery.
- Core, Chromium and synthetic WSL tests covered editing, Canvas, workspace behavior, file integrity, confinement, the disabled delivery path and portable attachments after opt-in. The npm runtime dependency audit reported no known advisories. Live native support for other host and gateway combinations was not verified for this release.

[Desktop SDK](https://hermesagent.com/docs/developer-guide/desktop-plugin-sdk) · [Catalog admission policy and schema](https://github.com/NousResearch/hermes-agent/blob/818cc18b4afd14c98ef3260b5214fb0e74137b47/plugin-catalog/README.md)
