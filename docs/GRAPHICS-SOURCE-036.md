# Graphics source inventory — 0.1.36 candidate

CI #82 (46799503705), head 960c0e9, completed successfully: npm test and full browser suite including the deep NPC transaction test passed; deploy skipped. At least one Champion conversion was actually exercised; inspect npc-content-audit.json for exact supported/missing pairs. This does not certify every source form. Main remains 0.1.35.

CI #83 (46801598805) PASS: 363 item, 176 outfit, 65 magic-effect and 11 projectile raw DAT tag-22 entries; eight GLSL files and five textures archived; lexical references in order.lua and 050-function.lua. Upstream OTClient 7.80–8.54 attribute shift and ThingAttrLight=21 confirm raw tag 22 contains little-endian intensity/color. The original exact custom client implementation and server world clock are still absent.

## Archived vs playable

- Original DAT/SPR: all raw DAT attributes and sprite indices are preserved for 10,171 item definitions, 1,078 outfits, 203 magic effects and 37 distance projectiles. The original 61,977 sprite slots are archived as 61 atlases. These large reference packs are not production payloads.
- Original shader archive: the exporter copies matching OTClient/data/shaders/*.frag and OTClient/data/images/shaders/*.png byte-for-byte with SHA256. This is not a complete OTClient engine, module or shader registration archive. Actual shader inventory must come from the audit, not the glob patterns alone.
- Wardrobe mask rendering is already implemented (checkpoint 0.1.35). Lighting, world/day-night timing, per-object sources and nondefault shaders are not ported. Existing browser caches and mobile QA are not measurements on a physical phone.

## First graphics batch: evidence only

`npm run audit:graphics-source` reads and checksum-verifies the existing archive. It lists the four DAT categories, raw attribute 22 (four bytes per existing 8.54 importer) and both little-endian words, shader paths/uniforms, original texture dimensions and lexical references to named lighting/shader APIs. The JSON report is written to test-results/graphics-source-audit.json and the summary is emitted in CI. Raw tag 22 is a candidate; do not claim the words are verified light intensity/color until the matching client implementation confirms them. A Lua match is not proof of a functional or complete source timeline. The audit does not add to dist, execute shaders, invent any source, or change save schema/gameplay.

## Next gates

1. Verify CI for this audit and read its actual inventory; reconcile against the exact client light/registration source before choosing runtime rules.
2. Preserve source light metadata independently from art, trace actual item CID/actor look/effect ID and lifetime, and keep map positions/floor occlusion correct. No ambient clock or torch range guessed from another game.
3. Port verified ambient and local sources in a bounded, viewport-scoped pass; original special shader bindings separately. Preserve native wardrobe colors, gameplay, offline/save1, mobile touch and frame budget. Test disabled/reduced-quality fallback, resize/rotation, no persistent source after removal, and compare against original screenshots.
4. Run full browser regressions and real Android/iOS device checks before claiming performance or visual parity. No merge or deploy while gates remain unresolved.
