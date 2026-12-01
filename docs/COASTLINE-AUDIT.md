# Coastline and camera audit — 0.1.28

## Scope and evidence

Owner reported a persistent vertical cut at about device x468 in three 2400×1080 farm/coast screenshots, and a walking trainer/Oddish standing on the sea. The attachment pixels are not the exact RGB background used by the previous raster check, so the old zero-background-pixel test alone cannot certify this report fixed.

Read-only DAT/OTB inspection confirms source fishing-water client629–634 (server4620–4625) are ground and DAT-walkable, but the previous water movement classification contained only client4809–4814 (server4820–4825). Fishing-only blocked water variants are now classified as water too, while their source blockers still prevent Surf. Ground is resolved from source traits and native edit clientId, rather than blindly taking the first art string. Explicit source bridge clients remain land. Do not infer water from blue pixels: client10194 is a blue brick floor and must stay land.

The six legacy629–634 variants are not referenced in the current packed map. This was a verified classification gap, **not proof of the exact position/cause in the owner's screenshot**. Current packed northern-water cells were already blocked by the previous traversal code in the headless fixture. Additional defenses now reject blocked Surf entry before changing state, and staircase travel validates the destination through runtime collision rather than the raw exported walk bit. Old sea saves recover to loaded, clear same-floor shore within48 tiles; party, coins, inventory, JSON schema/key and valid Surf saves are preserved. No arbitrary open-sea walking, world-coordinate reset, or new save field.

Camera motion now shares a single snapped output-pixel phase for static art, animated water, overhangs and actors. Individual atlas crops and original ground edge overlap remain. This is renderer hardening; the exact persistent device stripe was **not reproduced** in the current desktop headless build, so physical Android confirmation remains open. No claim that all devices or all world regions have been manually verified.

## Verification

- Full packed-map collision audit checks969 source water palettes across479,235 tiles, including23 bridge palettes. Logic tests cover every source fishing-water client, foot/pet/manual/path restrictions, bridges, native ground edits, diagonal corners, valid Surf, nonwalk/solid water blockers, and save-v1 recovery.
- Browser uses actual northern map:514 loaded water cells reject foot/pet movement; real shore joystick and path attempts stay on shore; an old ocean save recovers without losing321 coins.
- Source grass is rendered across the viewport at nine fractional scales (including1.1666667) and checked for dark vertical stripes, beyond background-RGB-only detection.
- Five viewports (800×360,844×390,853×384,960×432,390×844), five real farm/pond/cliff positions, three scales:75 full-scene raster samples. Source long wood posts and tree silhouettes are not mistaken for a full-height seam.
- Full npm test and npm run test:browser are required before merge. Screenshots under ignored test-results/coast-*.png are emulation evidence, not physical-phone validation.

## Next

Confirm the new deployed build on the owner's actual device if the exact stripe returns. Continue source skill restoration from CODEX-NEXT; this map hotfix does not advance the222/264 mapping count or declare pending42 source rules complete.
