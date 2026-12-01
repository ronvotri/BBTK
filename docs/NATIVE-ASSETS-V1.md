# Native animation inventory v1 — asset branch

Original section below records extraction0.1.24. **Current0.1.25 integration loads item/outfit packs**, as documented in NATIVE-WORLD-ANIMATION.md. Projectile art/timelines remain separate; this is not full skill parity. Keep gameplay work on its own branch and reconcile with latest main before integration. Original binaries stay local; D:/3rd bbtk lvl was read only throughout.

## Reproduce and verify

`python tools/export-native-animations.py "D:/3rd bbtk lvl"` (Pillow required), then `npm run audit:native-assets`. The exporter reuses only the existing export-world.py DAT/SPR/OTB reader prefix, not its map writer. It verifies source hashes again at the end. A second extraction produced identical pack names/checksums. CI checks the committed data without needing the private source installation.

Actual files: OTClient/data/things/854/tibia.dat (308956 bytes, SHA256 0126481ad8e7365e5810e7d5aba6f3b02145d9c2ef1849cedcab1527eec71e4e) and tibia.spr (63812270 bytes, SHA256 302b69d0e28c1dcc9a4220943092f8694cca345eadc8c9f15f35744065c72064). Client/bbtk.dat and bbtk.spr match this pair. DAT inventory: item IDs100–10171, 1078 outfits, 203 magic effects, 37 distance missiles. No binary/client/database/save upload.

## Exported scope

- All37 distance-shoot DAT entries, all actual directions/patterns/frames/layers. Lua0 is valid and maps to DAT1; namespace category3 is distinct from magic category2. Do not use magic capture-ID guards against projectile IDs or substitute a Pokéball magic sheet for missing skill art.
- 75 outfits: literal lookType IDs in moves.lua, native NPC XML look IDs, and the four reviewed Rest poses. Retains all patterns, actual frame counts, original base/mask layers separately. Mask layers are **not** guessed final outfit colors.
- 223 animated items actually referenced by the full-map art registry. Static objects remain static; no invented NPC/item animation. All381 sheets/layers and2701 frame-pattern cells are verified.
- Separate content-hashed base64/gzip JSON packs: projectile233432 bytes, outfit1766320 bytes, item1820820 bytes. Each below25MiB; existing content/world packs untouched. Manifest includes each PNG checksum, native sprite-ID vector, dimensions, displacement and frame-layout formula.

`assets/native-v1/manifest.json` inventories87 literal projectile call sites, requested IDs and unresolved dynamic look expressions/helpers. Missing literal requested assets:0 **within this selection**; this does not mean all helper/species/action art has been identified. See pendingHelpers/unresolvedLookExpressions. Original 8.54 DAT contains frame counts but no phase durations; timing stays unknown rather than fabricated. Existing source outfit/magic timing still needs rule-specific interpretation.

Contact sheets: projectiles-preview.png, outfits-preview.png, items-preview.png under assets/native-v1, generated solely from native first frame/pattern/base layer, nearest-neighbor previews. No generated sprite art. They demonstrate available pixels, not correct runtime behavior.

## ID/orientation evidence and next integration

The local original constants define distance-shoot IDs starting at0. Legacy [TFS AddDistanceShoot](https://github.com/Fir3element/tfs/blob/master/protocolgame.cpp) sends type+1; [OTClient missile.cpp](https://github.com/edubart/otclient/blob/master/src/client/missile.cpp) selects directional patterns, and [protocol parser](https://github.com/edubart/otclient/blob/master/src/client/protocolgameparse.cpp) consumes the transmitted missile ID directly. This is a compatibility inference corroborated by DAT category3 and previews, not a claim that the local server binary was decompiled. Preserve manifest offset and verify known visible casts before general runtime use.

Next: add a bounded lazy image cache and content-hashed offline preload on reviewed runtime integration; render projectile launch/end, direction and interpolation from each inspected Lua call, with world.clock birth/expiry and caster removal/KO/form/floor/Shiny cancellation. Do not mark all75 projectile-pending rules complete merely because all37 native sheets exist. Dynamic special poses (Hurricane/Rollout/Jump Kick/visibility) and timing helpers remain pending until their actual Lua is restored and tested. No asset-branch direct deployment.


Validation after merging verified gameplay0.1.24: full npm test and headless npm run test:browser PASS. Additional browser decode/canvas test draws all381 native PNG layers sequentially (380 nonempty, one authentic empty layer retained); no fabricated replacement. Source pack checksums remain unchanged. This verifies available pixels, not live projectile integration, mobile cache overhead or source animation timing.


## Extension for native world animation — 0.1.25 workstream

Map+interactive content selection now includes258 animated item IDs (223 map IDs plus35 content/furniture IDs previously omitted). Aquarium client ID10129 has13 genuine frames. All37 projectiles and75 outfit exports are unchanged. Added animation-policy.json: original AnimateAlways flag/raw frame count/displacement metadata for all1078 DAT outfits and original NPC XML appearance/speed/walkinterval references. This is metadata for1078, not1078 exported pixel sheets. Missing literal requested assets remains0. Export totals440 original layers (the35 added objects include multiple original layers).

8.54 raw attribute28 corresponds to AnimateAlways after the post-7.80 chargeable-attribute shift; documented by upstream [thingtype.cpp](https://github.com/edubart/otclient/blob/master/src/client/thingtype.cpp). Runtime fallback policy follows [item.cpp](https://github.com/edubart/otclient/blob/master/src/client/item.cpp) and [const.h](https://github.com/edubart/otclient/blob/master/src/client/const.h) (500ms/item frame), [creature.cpp](https://github.com/edubart/otclient/blob/master/src/client/creature.cpp) (AnimateAlways loops per1000ms). These are upstream compatibility defaults, not encoded per-frame durations from the local binary. No walk-only standing NPC loop is invented; Oak look177 has one source frame and remains stationary. Runtime integration is separate feature/native-world-animation.
