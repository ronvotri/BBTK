# Native light metadata — 0.1.36 candidate

CI #83 (46801598805) PASS: 363 item, 176 outfit, 65 magic-effect and 11 projectile raw DAT tag-22 entries; eight GLSL files and five textures archived; lexical references in order.lua and 050-function.lua. Upstream OTClient 7.80–8.54 attribute shift and ThingAttrLight=21 confirm raw tag 22 contains little-endian intensity/color. The original exact custom client implementation and server world clock are still absent.

## Evidence and provenance

Upstream OTClient (MIT; existing license in vendor/otclient/LICENSE) provides compatible 8.54 parsing and a reference local-light renderer, not proof of the owner's exact custom engine. Reviewed Git blobs: `src/client/thingtype.cpp` 64ef4b485c549051abc816d94671c9aab2844606, `src/client/thingtype.h` 626fa9acc149c1060351f6fd39fa603097ea01de, `src/client/lightview.cpp` 509c628438fbb5b7878cfb0ed13ab557967df850, `src/framework/util/color.h` 4750b0427db739f65e819c5767de1c59e8764da6. Sources: https://github.com/edubart/otclient/tree/master/src/client and https://github.com/edubart/otclient/blob/master/src/framework/util/color.h. The existing owner-supplied DAT archive provides the actual light values; no values are substituted from Tibia maps.

## What changed

Build verifies archived DAT metadata checksums and embeds only a small registry of original intensity/color words by DAT category and client ID. Original 61 atlases, shaders and source packs remain out of the boot payload. `BBTKLighting` resolves direct map art client IDs and content overlay server IDs via their explicit clientId mapping. Effects and projectiles use the verified +1 Lua-to-DAT offset; outfits use original look IDs. Palette conversion, radius capped at 8 tiles, intensity-dependent brightness, and quadratic falloff follow the reviewed upstream reference. Unknown wide raw values and black/zero colors remain available as metadata but do not produce a renderable profile. No ambient source, floor compositing, live creature light overrides, shader registrations, or effect lifecycle bindings have been implemented. The visual renderer remains unchanged.

## Verification and next gate

CI must check every original pair, compact payload budget, exact generated bundle, namespace offsets, palette and browser map/overlay lookup. Physical phone performance and visual parity are not yet tested. Next: source-reviewed ambient/world-light policy, bounded current-floor light collection from actual rendered item/actor/effect positions and lifetimes, then a separate compositing pass with fallback. Keep the game offline, save1 and existing art/UI. Do not merge or deploy yet.
