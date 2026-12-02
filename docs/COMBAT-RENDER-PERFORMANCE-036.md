# Combat rendering performance — candidate 0.1.36

Scope: native magic, native distance projectiles, source wall sprites. Test viewport bounds before requesting images/crops, using exact existing destination rectangle, sprite size, displacement and zoom plus a one-output-pixel edge guard. When optional DAT lighting is active, preserve effects whose own light reaches the viewport even if sprite itself is outside. Invalid geometry fails open. Projectiles calculate their actual interpolated position before the culling check. No changes to capture visuals, field effects, clone art, generic fallback lines or popups; these require separate review. Keep original queue and caster guards, collision, animation, damage, and save1 unchanged. No reduced resolution or cap changes.

Verification: geometry tests (four edges, oversize/displaced art, subpixel margin, light reach, invalid input); browser synthetic render-only crowd fixture 152 entries (40 magic/96 projectiles/16 walls), 3 visible and 149 completely outside; spy on image/crop request paths and assert no queue removals; separate edge light check with original DAT data. Expected counts are not measured until CI; fixture does not simulate 152 concurrent real casts. Existing source combat tests retain gameplay coverage. Parent CI #94 logic passed, browser pending at authoring; do not supersede an active full CI. Physical phone FPS remains unknown. No merge, deployment or save/version change.

## PR integration

Parent CI #94 completed successfully; a6ed080 fast-forwarded into draft PR #15 without force on 2026-12-02. CI #95 (46835798712) is the first full integration test for combat culling. Results pending at authoring. No merge/deploy.

## CI #95 failure and deterministic regression

Logic passed; full browser stopped at Seed Rain post-birth draw assertion (line 11), before the new crowd fixture. Direct drawSourceProjectiles calls did not update camera after moving player. Now explicitly sample the real shot position/time, pin viewPlayer for timing test and test offscreen/reentry with same shot identity; keep damage/target checks and restore all fixture state. No gameplay change to address this likely fixture issue. New CI must confirm.

## CI #96 result

Full suite PASS. Three real source projectile casts recorded before=0, after=1, offscreen=0, reentered=1 and actual damage/target lock. Render-only fixture 152 checked, 149 culled, one lookup for each magic/projectile/wall. Not physical FPS. Deploy skipped.
