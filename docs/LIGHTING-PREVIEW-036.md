# Native Lighting preview — 0.1.36 candidate

## Scope

A first executable local-light renderer using the original 615 DAT intensity/color pairs and the reviewed OTClient-compatible profile. The original custom ambient/world clock and live server light overrides are absent; this is **not** day/night parity. The preview is deliberately opt-in via Settings, with user-selected neutral 25%, 50%, or 75% ambient. Default off each reload; no save schema or gameplay changes.

## Implementation

- Collect from successful draw paths: actual map art (direct client ID or content overlay mapped server ID), native actor looks/NPCs/clones, base-art look fallback only where an original key exists, current magic and capture/field effect IDs, moving source projectiles and temporary source wall CIDs. Missing/unavailable art produces no light; fainted actors are excluded as an offline lifecycle choice. Effects use the existing drawing/lifetime/validity checks. Current player floor only; lower-floor lighting and wall/roof occlusion are not claimed. Center uses current tile projection rather than exact custom-engine sprite bounding geometry.
- Rebuild every frame; deduplicate matching location/profile, cap at 128 nearby lights and keep nearest if cap exceeded. Clip by influence bounds. Use at most 512 pixels on the longest light buffer axis, 24 cached 64x64 light textures, quadratic falloff sampled into gradients and additive light, multiplied into the scene before floating damage numbers. Scene labels are part of the lit canvas; DOM HUD is unaffected. Existing cave vignette remains. Disabled mode allocates no lightbuffer; release on disable or graphics fallback. No per-frame pixel readback in gameplay.
- Preview settings are transient and not gameplay entitlements. No automatic time simulation, player torch/default ambient, shader Rainbow, or dynamic original doSetCreatureLight script behavior is invented.

## QA

Add deterministic collector tests (floor, viewport, cap, dedup, fresh frame, buffer dimensions) and headless browser tests using actual archived light metadata and loaded map art in a temporary test-only tile overlay, pixel samples, default off, buffer release and portrait/landscape/desktop resize. The test fixture is never added to the actual map or save. Verify CI and capture actual device performance before considering defaults or release. Existing cave and old-save regressions remain mandatory. No production deploy.
