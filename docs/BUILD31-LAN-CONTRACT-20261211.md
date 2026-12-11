# Build31 — LAN practice-duel contract (internal)

Stacked on Clan guide PR #96 at 9158f41037c8d126273475b844c95ded770b21e5; no map/editor, production bundle, release or update-feed changes.

- New standalone src/lan-battle-contract.js: allowlisted copied roster snapshot, active index, level/boost/size/gender, Shiny quality, source traits and exact canonical active/passive move index plan. Level-locked moves retain canonical positions; actual cast validation remains future work. No save, ownership, inventory, position, XP, name override, HP, cooldown or status import. Legacy missing traits are neutral; Shiny quality must be resolved before projection.
- Conservative SHA-256 exact-byte compatibility helper for separately supplied complete runtime/rules and arena bytes. Future packaging must bind these to the actual installed bundle; this helper does not identify or automatically hash all current production combat dependencies.
- Proposal digest binds schema, rules, room, host and guest snapshots in role order. Both independently collected peer approvals must match the same digest; stale edits/reversed roles/room changes invalidate consent. Current transport v1 is unchanged and cannot send these snapshots or approvals yet. This module is not peer authentication or anti-cheat proof for local editable saves.
- Locked practice state copies both teams, initializes HP100/status/cooldown clean, and assigns distinct side/slot IDs. No World mutation or simulated combat. Fresh start is an internal practice design choice, not a new live gameplay rule.
- Unit coverage: actual base catalog learnsets, fixture Shiny, malformed data, digest sensitivity, stale consent and detached copies. Added to npm test and test:lan. CI pending.

Remaining before playable PvP: bind exact runtime fingerprint, protocol version and independent snapshot acceptance to real WebRTC; authoritative fixed-step symmetric combat/intent validation, status/passive/KO, arena and input/UI, disconnect safety, save isolation tests on two actual devices. Do not expose a LAN button or claim playable multiplayer before these pass.
