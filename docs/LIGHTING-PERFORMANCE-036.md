# Lighting performance — 0.1.36 candidate

Existing CI #92 confirms the real map light hook and browser pixel path: 69 sources in its temporary real-map fixture, buffer 195×422, source [7,206], center pixel [255,255,160,255]. These figures are not a device FPS benchmark.

Each draw previously cleared the lightbuffer and drew each collected light texture again even when the light scene was unchanged. Now retain only the most recent completed frame (at most 128 sources) and its ambient byte. Reuse exact matching ordered light scenes at unchanged viewport, floor and zoom. Compare actual fractional coordinates and radius, not merely rounded dedup keys; color/brightness/source kind also match. A changed scene, ambient, buffer resize, source removal, mode-off release or renderer failure cannot leave stale light. The main canvas is multiplied anew on each frame, so moving non-light actors and ordinary effects still render correctly. No frame rate limit, sampling reduction, smaller buffer or change to original metadata. Clock label only reformats when its reference clock sample or cave state changes.

Tests: same-scene equality, exact fractional movement, floor/zoom/size/light/color/ambient/removal invalidation; browser 12 repeated frames with identical pixel and no extra lightbuffer rebuild or bubble draws; move source, change ambient, remove source; existing Flash and day/night and rotation regression. Counters measure work avoided, not FPS. Physical-device comparison still needed for standing still, moving camera, dense town, combat, cave Flash, resize, prolonged play and thermal/battery behavior. No save, gameplay gating, version, merge or deployment change. CI pending.

## CI #93

Full logic/browser PASS. Actual fixture recorded 12 repeated frames, 12 lightbuffer reuses, 12 avoided bubble draws, and identical pixel. Movement/ambient/source-removal invalidation and prior Flash/day-night/rotation regression passed. No physical-device FPS measurement or deployment.
