# Owner corrections — source sprite sizes, controls and private GM

Latest owner decisions2026-12-04 supersede the earlier Dex-metre display, x2 preview, ±15% band and altitude-shadow experiments. Implementation is being validated; do not call it live until publication proof is appended.

## Final behavior

- World art uses original native DAT/SPR opaque sprite height for the actual source look/direction.146 canonical look IDs come from monster XML definitions;5 legendaries use their original exported outfit references. All151 have source sprite bounds. Existing PMD art keeps its aspect ratio and foot anchor while matching that native height; native poses retain original proportions. No fabricated snake-height coefficient or x2 multiplier remains. Dex dimensions remain informational.
- Neutral south-facing source footprints: trainer32px, Dragonite/look21061px, Dragonair/look6147px, Dratini/look5822px. Different source poses/facings retain their own dimensions. Mounts use their original mounted outfit measurements, not a standing-Dex height.
- Individual sizeScale0.90–1.10; new RNG900..1100/1000. Valid legacy0.85–1.15 values clamp at new boundaries, never reroll. HP=sizeScale; walking speed=2-sizeScale. Source traits/boosts remain separate. Human375ms/cardinal and canonical base-Speed mapping stay; Fly is3x that Pokemon's normal movement. Source collision/diagonals remain.
- No gray shadow for fainted Pokemon or flying trainer. Living ground actors retain shadows; selected pale-red capture ring remains.
- Full-map player marker shows actual XY on every viewed floor, after fog/labels. It reveals no terrain. Fit includes the marker even outside a floor's terrain bounds; empty floors have no invented terrain. Two real upper/basement maps plus16 render states with a shared bitmap fixture are distinguished in tests.
- Default keyboard: F1–F6 skills, F7 Other,1–6 items, F8–F10 visible context buttons. Aiming reserves F8 throw/F9 cancel even if throw is disabled. Space opens a visible NPC/service interaction instead of summoning; it never becomes an automatic throw. Fly exclusively maps F1 up/F2 down/F3 land. Movement/camera collision unchanged.
- Settings opens an accessible key editor; changes persist in current character save1. Reject overlapping keys in simultaneously active groups. Flight may share combat/item keys because those groups are hidden while mounted. Ignore typing fields; clear held movement on pause/blur/release. Touch buttons use the same guarded actions. Escape remains close/cancel.
- Private GM capability `story.testTools={version:1,gm:true}` is provisioned only in a separate private owner save, never bundled. No name/level-based automatic grant. Normal profiles stay hidden/denied. This is offline test tooling, not a server authentication system. Name/#ID resolver supports available Pokemon only, level1–100, party/PC overflow and bounded legal same-floor wild placement. No new source species, collision bypass, private account fields or credentials are shipped. Import the updated private GM JSON to use it; the previous private save is unchanged.

## Checks

Actual canvas-pixel probes verify source body heights/feet across eight directions;151 source references; legacy range clamp and persistence; keyboard and touch flight without shadows; KO shadow removal; marker/fog guards; real item/skill/Other/context actions; remap/conflict/release/reload; scoped GM give/spawn/PC/invalid-input guards. Full local suites/exact-head CI and actual-host proof follow before publication. No physical-phone certification.

Quest-source recheck: QUEST-SOURCE-RECHECK-036.md. No invented quest/wardrobe rewards. Main/version/tag remain unchanged. Cloud parallel work must use its own branch; see CLOUD-PARALLEL-036.md.
