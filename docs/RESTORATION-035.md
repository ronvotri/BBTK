# Source restoration 0.1.35

This batch follows verified main0.1.34 `bef0a1a8439bdcb0c72242477d8d36a0130c212d` (PR13, PR CI74/main CI+Wrangler75, production boot, old0.1.30 JSON import/reload, controlled optional SW update and actual production burn→KO→respawn passed).

## Newly restored assets and wardrobe

The original XML defines44 male/female wardrobe pairs. Only18 sale entries plus the default pair were previously exposed. All44 are now present, with exact source storage gates. The second XML outfit has no quest restriction and is free as in the source. The24 quest-only pairs have no invented shop price or automatic unlock. Existing18 shop prices, vendors, ownership and save data remain.

The independent `feature/native-appearance-assets` imports contain102 native looks, including100 layered looks and50 previously unavailable base looks (49 wardrobe looks plus temporary Team Slice look383). Combined with existing art,523 referenced looks are available. The supplement is2.67MB, not a duplicate export of every existing single-layer sheet; each Cloudflare file stays below25MiB. Checksums, sprite IDs, dimensions and a preview accompany the content-hashed pack. Original DAT/SPR files were read only.

The source shader's yellow/red/green/blue mask channels now color head/body/legs/feet.133 colors use the credited upstream OTClient19×7 palette; the supplied client has the shader and Lua selector but no C++ palette implementation. Palette provenance and MIT notice are in CREDITS.md/vendor/otclient/LICENSE. The offline bundle includes this notice. The four channels can be changed in the character wardrobe and persist in save1; old saves remain base-color0. Existing default trainer159 is preserved until the player explicitly changes clothes/sex. NPC XML colors are applied when available. Shared source art is never mutated; rendered cells use the existing bounded native caches.

All88 wardrobe looks have exactly one Y pattern. There are no wardrobe addon sprites in this DAT to restore. No addon art, frame or unlock is invented. Looks1032/1033 have four source layers: all are archived; rendering retains the established base/first-mask behavior, not an unverified four-layer shader.

## Three active spells outside moves.lua

Source files are preserved verbatim with SHA256 in assets/source-external-spells.json. They bind to actual original active profiles without adding permanent slots:

- Silver Wind: Bug, seven fixed-direction three-cell bands150ms apart, native105/106/103/104 on odd bands with source offsets.
- Bone Rush: Ground, two through five target hits at300ms intervals, native projectile5 and effect155. One offline damage budget is split across the chosen hit count; caster/target/range/floor/recall guards remain.
- Team Slice: Bug damage despite the old move-info Normal label, outgoing/returning projectile18 (return at300ms from cast snapshots), effect128,100ms invisibility and source native look383 for200ms. Original `storage10023 >=2 or isImage` is adapted to two living source Shredder Team copies belonging to that caster. Without copies it causes no damage and explains the prerequisite. It does not create free copies or bypass source blockers.

Original server automatic-proc chances are not added as failures to explicit manual skill presses, consistent with existing offline adapters. Source reflect uses the existing guarded single-cast mirror adapter.265/265 moves.lua bindings remain their own denominator; these three are separately sourced from spells/scripts.211/212 active names now have source adapters; Transform retains the existing custom form adapter. This is not full server equivalence.

## Portable source and remaining limits

assets/source-spells archives all283 original spell Lua files and the283 script registrations, with zero missing registration files. Both decoded legacy Vietnamese and exact original bytes/checksums are retained. This is source reference for Cloud work, excluded from the browser payload; it is not arbitrary Lua execution. No database, credentials, account data, server binary or online client executable is imported.

assets/original-library preserves every one of the61977 original SPR slots as61 lossless PNG atlases, plus every DAT category/attribute/sprite index (10171 items,1078 creature looks,203 magic effects,37 distance projectiles), source OTB ID mapping and130 additional gameplay Lua/XML/shader/texture source files from explicit whitelisted roots. Exact raw bytes and SHA256 remain available. These reference libraries are excluded from dist and offline precache. All61 atlases are decoded in the browser and verified against their RGBA checksums. This makes original image/script review possible on Cloud without copying client binaries or requiring D:. It does not automatically make unused outfits/items/NPC scripts playable.

docs/generated/original-client-inventory.json verifies that all three DAT copies and all three SPR copies in Client/OTClient are identical. There is no overlooked alternative sprite revision there. Only eight OGG files were found: bot/chat alerts, not a battle soundtrack/cry library. They are not substituted for skill sounds.34/38 Surf source sets remain intrinsically single-frame.

Not certified: every quest branch/unlock route,185 unregistered monster XML/missing stats, broken source NPC/coordinate links, original lighting/nondefault shaders, four-layer shader behavior, physical-phone visuals. Unused DAT entries are not silently spawned as new game content. The current machine inventory is docs/generated/restoration-coverage.json; old42/32 skill-pending summaries are superseded, but zero binding gaps still does not mean the entire original game is finished.

## Verification gates

Full npm test and npm run test:browser; source/raw-byte/PNG checksums;44 wardrobe ownership gates; palette/channel pixel assertions; visible recolor/save reload; all206 imported PNG layers decoded; three actual active-slot casts and native projectile/pose assertions; damage budget and recall tests;150 ordinary-species trials load the three new source bindings; offline/mobile/landscape regression suites. Check this head's own PR CI, main CI, actual Wrangler deploy and production save/feature verification before reporting it live. Headless testing is not a physical-phone test.
