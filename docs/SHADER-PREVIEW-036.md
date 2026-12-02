# Original GLSL preview — 0.1.36 candidate

CI #85 (46804414772), head cc6c36e, PASS npm test and full browser suite; deploy skipped. 615 raw light entries, 8927 bytes, 157 map art keys/12 content overlay keys with light data, 69 sources in the temporary browser scene, source [7,206] rendered center RGBA [255,255,160,255], buffer [195,422]. Portrait/landscape/desktop and release passed. Physical devices and original ambient remain unresolved.

## Source findings

The verified source archive contains 8 GLSL files (map_default/map_rainbow/outfit_default/outfit_rainbow, vertex and fragment); the exact SHA256 is retained for each. Map Rainbow adds u_Tex1 to base texture; outfit Rainbow multiplies the original base by the effect texture only where the mask alpha exceeds 0.1. Original vertex code uses direction (1,0.2), speed 200, texture-size constant (466,342). Actual rainbow.png is 456x342; do not correct original GLSL. Its SHA256 is d2d60df57fc9286f2d7b0cd6e3f5293be763bd2dbaaa940bfdde4a47a1258430. Brazil, gold, stars and sweden textures remain archived; no binding evidence. Exact original module registration, texture selection/sampling policy, shader entitlement and time units are not in the source archive.

## Implementation

- Build checksum-verifies source pack, extracts only eight original shader texts and Rainbow PNG, payload under 280 KB. Original archive and unrelated textures stay out of dist. Data is offline in existing content-hashed bundle.
- WebGL2 adapter converts GLSL ES 1.00 syntax to 3.00 (attribute/varying/texture2D/gl_FragColor and precision declarations). Shader arithmetic is unchanged. WebGL2 permits original non-power-of-two texture repetition. Nearest base sampling, linear repeat on effect texture, manual time in seconds and identity/orthographic matrices are explicit preview binding choices. Source outfit base and mask are packed adjacent to preserve u_Offset. No full scene/actor gameplay shader is enabled.
- Settings has manual Map/Outfit Default/Rainbow preview and time slider. Map samples currently rendered scene; outfit uses current two-layer look or labeled original sample. Compile lazily, texture size and viewport bounded, no extra continuous draw loop, release on close/settings hide and context failure. Unsupported WebGL2 falls back without impacting ordinary canvas or lighting. Preview changes no save, outfit ownership, map, player state or combat.

## Tests and next gates

New CI must verify exact source hashes, compact payload and real WebGL2 compilation/link of all four pairs. Pixel formula tests use controlled texture fixtures (not shipped artwork) to prove additive map and masked outfit behavior; user-facing preview uses actual original Rainbow PNG and current map/archived outfit. Check portrait/landscape and release. This is source shader preview, not original gameplay entitlement or full parity. No physical device verification or deploy.

Original dynamic lighting evidence retrieved from source archive: data/actions/scripts/tool/order.lua line397 checks Flash HM and line400 calls doSetCreatureLight(poke, 8, 215, -1); data/lib/050-function.lua getTibiaTime calls getWorldTime at line141. Restore source-specific Flash light after reviewing existing field action/recall/reload lifetime policy; no world-time cycle invention. Obtain original server clock/ambient implementation and shader registration from local source when available.

## Candidate shader preview follow-up

CI #90 passed full logic/browser including original four shader pairs and exact pixel formulas. Original texture registration remains unknown. Default outfit shader now receives current trainer head/body/legs/feet RGB palette via four u_Color matrix columns; fallback sample remains white. Rainbow formula is unchanged. Preview requires open Settings drawer, expanded details and visible document; deletes shader programs, buffers and textures on drawer close/tab switch/document hide; no automatic reopen GPU allocation. Browser tests exercise all four original mask channels and real UI close/reopen. Expanded shader lexical scan covers four verified packs and inventories archived client-module source files. Results are evidence candidates only, not automatic unlocks. Brazil/gold/stars/sweden remain reference-only. New CI pending.

## CI #92 result

Full logic and browser PASS, deploy skipped. Palette pixels [100,83,75,255], [67,100,0,255], [25,75,0,255], [50,0,0,255]; actual equipped palette matches; close/reopen/rotate/switch passes. Binding audit across 587 records produced 13 client assets, 0 client module sources, 0 candidate lines. This is not proof that bindings never existed: source extraction excluded the client modules/engine. Keep four unbound textures archived; obtain exact registration from local source or runtime observation before assigning effects.
