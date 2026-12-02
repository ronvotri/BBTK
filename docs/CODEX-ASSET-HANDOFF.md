# Native asset restoration — local Codex task

## Update 0.1.35

See RESTORATION-035.md for44 native wardrobe pairs,100 color-mask looks,50 newly available base looks, three external source active spells and the283-script source archive. Native frames/addons/audio limits are explicit; old skill-pending counts below are historical.


## Update0.1.33

See [SOURCE-PARITY-033.md](SOURCE-PARITY-033.md) for the current265-rule/89-projectile binding inventory, native poses/walls, bounded helpers and explicit source/offline differences. Older pending counts below are historical. Six active/four passive and original assets remain; binding coverage is not whole-game parity or physical-phone certification.

Scope: BBTK `ronvotri/BBTK`, current main. Read AGENTS.md, HANDOFF.md, CODEX-NEXT.md and ANIMATION-AUDIT.md first. **2026-12-01 ownership transition:** Codex local now owns both gameplay continuation and missing source art. This document is specifically the independent asset workstream, not a restriction on Codex gameplay work in the separate gameplay branch.

## Before starting
- Inspect git status and remote HEAD, preserve local uncommitted work. Fetch main, base a new branch `feature/native-asset-restoration` on latest main. No force push, no reset/discard. Keep asset import on its own branch and avoid simultaneous edits of shared runtime files; do not merge unverified assets into production main.
- Source directory `D:/3rd bbtk lvl` is read-only; locate actual DAT/SPR and original client metadata. Do not modify the online client or start a server.
- Inspect existing tools/export-content.py, export-world.py, export-catch-effects.py, DAT indexing and asset manifests. The packed content includes Lua but not the complete original DAT/SPR.

## Export and verify
1. Distance projectiles: all original DAT distance-shoot category sprites, directional variants/frames, map IDs from Lua to correct category and offsets. Magic effect IDs are a separate namespace. Preserve the capture-only guard; report missing IDs. Do not substitute magic or invented art.
2. Animated map objects/items: retain original frame count, actual available durations/phase metadata, layer, pattern, displacement, anchoring; include animated water/foliage/torch and other source objects only where animation exists. Ordinary doors switch source sprites; do not use Pokeball effects.
3. NPC outfits: inventory original look IDs from XML and source definitions; export directional frames and available walk/idle art. Do not invent motion where source NPC is stationary or source frames absent.
4. Produce a separate versioned native animation pack, source checksums and ID mapping inventory; use hashed asset bundles and keep each Cloudflare file below 25 MiB. Avoid bloating existing 15.6 MB content bundle. Keep offline load and mobile cache bounds. Do not overwrite existing packs until verified.
5. Create preview contact sheets and machine-readable audit of actual exported/missing IDs and dimensions. Run `npm ci`, `npm test`, browser tests where applicable. Commit exporters, manifests, documented outputs and tests on feature branch. Open PR for review and verify integration against the latest gameplay main; no force push or direct deployment from the asset branch.

Within the asset workstream, do not redo the existing gameplay/skill port or alter saves, encounter rules, balance, controls or thumbnail. Continue gameplay work independently under CODEX-NEXT.md. Report asset coverage and limitations precisely, not source parity. Integrate only after review of conflicts against newest main.
