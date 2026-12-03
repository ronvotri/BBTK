# Pokemon physique, movement and mobile UI — owner design,2026-12-04

This feature checkpoint follows the owner's explicit changes to dimensions, movement, selected learnsets and mobile presentation. It is an offline redesign, not a claim of matching the old server's balance. Keep PR15/feature branch; do not merge main, tag or bump version. Publish to the existing URL only after exact-commit CI and live checks.

## Dimensions and individual variation

`assets/pokemon-sizes.json` snapshots all151 canonical Kanto heights/weights and base Speed, plus Tyrogue's dimensions/Speed for the existing reward. Inputs are the primary PokeAPI CSVs, with URL/unit/SHA256 attribution. Official Dragonite2.2m is cross-checked at https://ph.portal-pokemon.com/pokedex/0149/. `tools/import-pokemon-sizes.py` also measures original transparent sprite bounds. No source game assets or files are modified.

The trainer reference is1.7m/32 opaque world pixels. A standard Dragonite is2.2m/about41.41 world pixels. Renderer scales both axes uniformly around the feet, rather than sizing by transparent sheet rectangles or compressing tall sprites. It retains original pixel art, source poses, native mounted art, direction/action clocks and nearest-neighbour rendering. Ground shadows scale with body width and remain identical for living/fainted states. Existing thin pale-red target ellipse and source logical tile collisions are retained; visible size does not create a new multi-tile collision engine. All151 species use canonical dimensions without an artificial same-size cap, so long-bodied species can be much larger and small species much smaller.

New wild/local spawns roll `sizeScale` uniformly at thousandth precision from0.850 through1.150. Respawns roll a new individual; successful manual KO-first captures retain the exact value. Party/PC, switching, evolution, JSON import/export and save schema1 keep that value. Legacy owned Pokemon and unscaled gifts default to1.000; old characters are not rerolled. Invalid size metadata becomes neutral1.000. Wild respawn state remains runtime-only, as before.

HP multiplier is sizeScale. Movement multiplier is2-sizeScale. Thus big individuals gain up to15% effective HP and lose up to15% movement speed; small ones do the reverse. ATK/DEF/special stats, skill damage budgets and cooldowns gain no size bonus. Existing percentage HP representation stays0–100; incoming final damage is divided by the HP factor once. Delayed/multi-hit budgets remain split once and KO rewards remain once. Canonical height and adjusted HP/Speed are visible in owned info; Pokedex shows canonical dimensions/base Speed.

## Movement

Owner explicitly replaced250ms walking with375ms per cardinal tile: two thirds of the former speed. Diagonals retain sqrt2 timing and original collision/corner/source gates. Canonical Speed60 is the explicit offline human reference. Pokemon cardinal duration is375*60/baseSpeed/(2-sizeScale). This applies to companion and wild movement and the Pokemon carrying a mounted trainer; normal walking and bicycles do not gain a Pokemon size modifier. Existing slow/speed buffs compose with this duration, and attacks/cooldowns are not accelerated.

At standard size: Pikachu Speed90 →250ms; Dragonite80 →281.25ms; Snorlax30 →750ms; Electrode150 →150ms. These are project movement mappings from canonical Speed stats, not literal Pokedex lore travel velocities. Wild AI aggression/roaming decisions, level ranges and catch rates are retained.

## Skill layout and contact

- Dragonite Hyper Beam is active, Sky Storm passive, Twister retained. Source move indices/cooldown-bank identities are preserved.
-32 Kanto species with supported sleep-inducing moves put that move in active slot6 and shift the other selected moves forward. No new moves or extra slots are granted.
- Snorlax Rest is active slot6 and Sleep Talk passive. Passives retain the existing bounded bonus system; this does not silently create an extra auto-cast attack.
- Lick/Bite/Crunch require adjacent same-floor contact to begin a cast. Pending approach and wild casts use the same range gate. Rejected distant casts consume no cooldown or HP.
- Owned active/passive rows and unlocked Pokedex skill buttons open keyboard/touch-accessible detail dialogs; nested pause and Escape preserve the underlying window. They show type, unlock level, actual offline cooldown, contact/range and bounded effect information.

## Traversal and mobile UI

Mounted travel hides combat/quick-item/context dock. Fly presents up/down/landing only; Surf/Ride/bicycle present dismount only. Up/down use existing floor relocation with boundaries/obstacles. Landing searches directly below, stops at blocked/water/occupied terrain, and never invents a horizontal teleport. Async actions reject overlap, stale position/member/travel and load errors without losing travel state. Normal combat controls return on dismount.

Depot removes the two instructional paragraphs, compacts header/tabs/quantity controls and gives the actual two item grids the remaining height. Transaction receipts still appear after actual transfers. Landscape568x320 and844x390 checks require at least one fully visible item row and in-bounds transfer controls.

Pokedex uses compact independent scrolling list/detail panes in landscape. Portrait uses a three-column searchable list and a separate readable detail view with Back/previous/next, canonical dimensions, stat cards, skill icons/details, evolution and HM text. Locked entries still require defeating the species; viewing/selecting does not grant discovery. No global map unlock is added.

## Validation and remaining limits

New logic checks cover151 dimensions, RNG endpoints, reciprocal HP/movement, neutral old saves, capture/PC/save1 persistence. New browser checks cover actual geometry/tradeoffs, source outdoor Fly up/down/landing, surf/ride dock states, nested skill info, all151 dimensions, sleep slots, exact melee range, canonical speeds, portrait/landscape Pokedex and compact depot rows. Existing personal-trait multi-hit assertion now includes the independently sampled size HP factor. Sleep Talk's old active conformance scenario uses an explicit isolated QA learnset to retain source-adapter coverage while production Snorlax stays passive; no assertion was removed or relaxed.

Full local suites, exact-commit CI and public-file/actual-host proof are recorded in HANDOFF.md after verification. Physical-phone GPU/touch certification remains unperformed; browser device emulation is distinguished from hardware testing.

QA timing follow-up: source snow asserts the owner-revised375ms walking pace. The accelerated tower-route driver now advances each actual cardinal/diagonal step duration using substeps of at most250ms (the simulation tick cap), rather than forcing movement every250ms. The400-second battle budget, all six victories, source collision, once-only Tyrogue reward and actual keyboard/touch/Mark/Heather checks remain unchanged. The complete route passes at the revised legal pace. A separate3-real-minute live-RAF smoke completed180014ms/26829 frames,18 moves,4 casts,3 source regions,36 samples and save/reload; it is not a30-minute endurance or physical-device certification. Existing source stat bonuses/boosts/buffs compose with size; ±15% bounds the size modifier itself, not all combined character bonuses.

Render verification follow-up: calibrate each source facing from its actual opaque idle bounds, not the maximum height of a different facing. Pixel probes decode the original image cell and inspect the real Canvas transform: Dragonite paints2.2/1.7 times the trainer height in all eight directions, humans remain32 world pixels in four native directions, and opaque feet align to the original ground baseline32. Canvas float32 tolerance is0.001 world pixel, below raster resolution. Name/HP labels follow actual body height; the original native pose proportions and source foot anchors are retained through grounded normalization.

Viewport-test synchronization: CI caught an old owned-info check reading a rectangle immediately after Playwright changed the viewport, before the app's scheduled service-viewport RAF. The shared headless gameplay helper now waits for actual CSS width/height to match visualViewport and two rendering frames before returning from setViewportSize. It does not wait during pre-ready loading tests, alter production code or relax any geometry assertions. Original portrait bounds remain strict.

Player/chooser follow-up: human ground shadow is now rendered in all four facings. Startup cards render native trainer art with each profile's own saved outfit and four mask colors using existing bounded image caches; previews do not alter saves or wardrobe ownership.

Health-cost regression: wild Selfdestruction pays its original full (or exceptional one-third) health cost regardless of defensive size HP. Ordinary incoming damage still uses the size factor. The target-specific transient bypass is restored in finally, never serialized; repeat KO rewards remain guarded.

Ship route QA now advances the actual375ms/diagonal step duration in capped simulation substeps too. The real source path passes2414 walked steps,94 immediate successful casts,44 wild defeats and6 recalls across the original stairs, without forced damage or endpoint relocation. Initial NPC approach and level/supplies are explicit fixtures; accelerated-clock browser emulation is not a physical-phone test.

## Final publication proof —2026-12-04

Runtime 513806e8932a7e1cfd30abd46d798d684418850f passed local npm test, all59 browser suites, and exact-commit CI169 (https://github.com/ronvotri/BBTK/actions/runs/47196321989). Published to the owner-authorized existing URL https://bbtk-web.pages.dev/ as Production c60e3b75 (https://c60e3b75.bbtk-web.pages.dev/). All23 public file SHA256 values match dist. Actual-host physique/feet/shadow, Fly up/down/landing, skill details, sleep/contact rules, mobile Pokedex/depot and independent native character-preview/import/switch/reload checks pass with zero page errors. A3-real-minute live-RAF smoke passed180001ms,38526 frames,18 moves,4 casts,3 regions,36 samples and save/reload. This uses isolated fixtures/QA relocation; it is not30-minute endurance or physical-phone certification. Git main remains2ab650959c1e6edeb63ba98b60c2fede20f3d839 at0.1.35; PR15 stays draft/unmerged. No tag/version bump. Documentation-only follow-up does not alter this tested runtime.

Pixel-size browser regression also verifies bicycle body scale never changes when switching between differently sized companion species. Existing source restoration gaps and deferred bag-tier rebalance are not claimed complete by this UI/gameplay batch.
