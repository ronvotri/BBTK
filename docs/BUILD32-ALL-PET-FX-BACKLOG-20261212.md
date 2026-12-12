# BBTK combat FX backlog — 12 Dec 2026

## Verified checkpoint (PR118, run 48951812694, commit 419731e)
151 base Kanto species; 844 active and 377 passive slots; 249 names. 136 active/53 passive slots supported by shared duel engine. 70 immediate arena source FX plans. 1032 slots without shared engine support, 119 supported slots without shared immediate FX adapter. These are scope-specific counts, not a total count of missing visual art. Vine Whip actual Bellsprout casts all four directions, 9 frames, cold-decode presentation replay PASS.

Prior audit flagged six names; existing dedicated CI evidence resolves their route classification:
- Rock n'Roll: Wigglytuff, nativeRockRoll passive; 0..2800ms nine phases, original 166, confusion, PASS in owned-passives.cjs. Do not alias or overwrite the learned Rock n'Rock adapter.
- Substitute: Mr. Mime, nativeSubstitute passive, original outfit1019, PASS.
- Emergency Call: Chansey, original effect24 in actual active support browser test PASS.
- Bone Rush: Cubone browser cast projectile5, effect155; two real catalog slots; source-adapter path PASS.
- Team Slice: Scyther, projectile18, effects128/22, pose383; conditional clones; PASS.
- Transform: Ditto special dispatch, real catalog browser test PASS; not a standard moves.lua mapping.

Real PvE passive trigger backlog: 372/377 enabled; four Selfdestruction (registered-trigger-pending), one Frost Breath (no matching registered XML trigger). Do not invent the missing source trigger or enable self-KO automatically without reviewing game design. These are gameplay-trigger gaps, not necessarily missing sprites.

## New audit
All installed catalog keys (including Shiny, regional and extra forms), explicit base Kanto subset, real owned passive variant resolver, source adapters including transformation, magic/projectile referenced sheet decode and dimensions/alpha; each slot lists source route, FX IDs, missing assets, flags, and shared engine/FX availability. Priority P0 asset review, P1 active fallback, P2 passive trigger, P3 shared engine, P4 shared FX adapter, P5 per-cast verification. No gameplay changes or guessed art. Existing source spell pose assets referenced but not all pose/item pixels validated; dynamic branch assets need dedicated checks. A successful sheet decode or plan is not exhaustive visual parity. Tests generate `test-results/combat-fx-backlog.md`, `combat-fx-backlog.csv`, `combat-fx-by-pet.csv`, and detailed `kanto-combat-fx-audit.json` as workflow artifacts; include highest-priority exact species/skill rows in CI logs. No public build or save/feed/map editor changes. New all-form QA pending.

## Confirmed sequence visual wave
The shared arena now has a separate confirmed-event adapter for fixed target sequences already accepted by the existing engine. It consumes accepted/evaded impact ordinals, anchors actual hit art at the current confirmed target position, keeps explicit source flashes at launch snapshots, and uses the same reviewed per-hit projectile routing as source-parity.js (Thunderbolt/Rock Slide sky legs, Magical Leaf/Icicle Spear/Swift/Razor Leaf/Bubble Beam direct shots). Delayed return shots use the confirmed simulation clock, and member switches cancel pending identity-bound work. Both LAN and offline trainer use this arena. No change to combat arithmetic, source PvE effects, wire protocol, roster, save or public release. Audit distinguishes immediate vs sequence plans; pending source status helper art, complex timed areas, passive dispatch and full per-cast pixel verification are not counted as complete. New tests exercise real Thunderbolt impacts, replay suppression, evasion and switch guards. CI pending.
