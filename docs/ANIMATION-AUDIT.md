# Animation audit — 0.1.2

## Update 0.1.35

See RESTORATION-035.md for44 native wardrobe pairs,100 color-mask looks,50 newly available base looks, three external source active spells and the283-script source archive. Native frames/addons/audio limits are explicit; old skill-pending counts below are historical.


## Update0.1.33

See [SOURCE-PARITY-033.md](SOURCE-PARITY-033.md) for the current265-rule/89-projectile binding inventory, native poses/walls, bounded helpers and explicit source/offline differences. Older pending counts below are historical. Six active/four passive and original assets remain; binding coverage is not whole-game parity or physical-phone certification.

Source pack currently contains 203 native magic-effect sheets and 264 extracted move rule blocks (effect IDs, mechanic names, some power). These counts do NOT establish source parity. Exporter sorts/deduplicates IDs, omitting call order, positions, delayed callbacks, projectile sprites and per-move geometry. Current combat uses one matched native effect per impact and a balanced local damage/status model. Frame pace (75 ms/frame, bounded 150–4000 ms) is a provisional rendering choice, not a source-confirmed duration. The generic stroke is retained only as fallback when no native sheet is visible. Do not blindly play every extracted ID: some are alternate paths.

The map exporter renders the first frame into its atlas; native object export also stores single-frame art. NPC world pack stores one facing frame, with look IDs retained. Some NPC looks overlap existing outfit sheets; those now face nearby players, but no synthetic idle/walking animation is applied. NPCs with missing sheets remain static. Actual walking behavior requires checking original XML/route settings. Reimport authentic item frames, NPC sheets/directions and projectile sprites from the read-only original DAT/SPR. The original source directory is not included in the GitHub repo.

Next work: inventory each active move against original Lua (especially timed/multi-hit/directional/AoE/projectile/summon), derive reviewed per-move timelines/areas with deterministic tests, then test actual game footage. Reimport original animation frames using an independent content-hashed pack below Cloudflare 25 MiB/file, preserve map seams/cache and save v1. No claim of complete original behavior until verified.

## 0.1.3: capture cross-contamination

Owner reported ball imagery during Absorb and door interaction. Ordinary doors called effect 21 without source verification. Support/Flash used 12, which is Ultra Ball success in export-catch-effects.py. Source move extraction is a sorted numeric candidate list and may include invalid semantic IDs. The generic queue now rejects IDs from ballRules oncatch/onfail, exported capture IDs, quarantined ID21 and byte-identical sheet aliases. Renderer independently skips capture-only entries; capture renderer is unchanged. Skills choose a remaining candidate or use existing simple fallback; no claim that remaining candidates match all source calls. The source parser, actual projectile/timeline geometry and object/NPC frames remain next work.

CI data audit confirmed reserved IDs [0,1,3,4,6,7,9,10,12,13,15,16,21,195,196]. Absorb source candidates are [1,139]; ID1 is reserved, so 139 is selected. 38 extracted move blocks contain at least one reserved candidate. This is a candidate count, not 38 confirmed player-visible bugs. The source door table can close to an unlocked closed ID rather than its initial locked ID; regression tests follow the source transition, then reopen.

## 0.1.5: per-action animation and evidence tooling

Read-only tool tools/audit-source-moves.cjs extracts lexical branch/call evidence from packed actions/scripts/moves.lua into CI browser-checks artifact; report includes source SHA256, line ranges, delay/projectile/area indicators, reserved effect candidates and starter snippets. Verify nested conditions and helper signatures manually before implementing a timeline. No changes to Lua damage/cooldowns. PMD visual playback now starts at actor-local action/hurt time rather than an unrelated looping phase; current companion FX prewarm. This is not source parity. Continue with audited starter skills, then grouped timelines and source DAT/SPR object/NPC frame imports when owner source is available.

## 0.1.6 — source-reviewed starter visual pass

Evidence: packed actions/scripts/moves.lua SHA256 782caeb5a760c2d3cc129f069ff20bdcc53185337857f58211783476f34ff27d; CI #19 source excerpts. This file describes source-visible placement/timing only, not complete gameplay parity.

| Move | Lua lines | Reviewed visual / scope |
|---|---:|---|
| String Shot | 502–507 | Distance shoot 24 only; no magic ID |
| Thunder Shock | 736–741 | Target125, distance shoot33 |
| Ember | 980–986 | Target145, distance shoot2 |
| Gust | 1167–1190 | Effect171 on odd cells 1/3/5/7, 200ms per cell; visual events at 0/400/800/1200ms |
| Vine Whip | 1544–1566 | North79 +1,-1; East80 +2,+1; South81 +1,+2; West82 -1,+1 |
| Absorb | 1566–1575 | Caster139; source damage effect literal 'none', extracted 1 is base argument, not magic effect |
| Quick Attack | 2292–2296 | Target153 |
| Tackle | 2555–2559 | Target153 |
| Acid | 2756–2762 | Target167, distance shoot11 |
| Poison Sting | 2808–2814 | Target167, distance shoot12 |
| Iron Tail | 3161–3165 | Target118 |
| Water Gun | 3319–3333 | North71 0,-1; East72 +6,0; South71 0,+6; West72 -1,0 |

Direct verified target spells no longer borrow generic secondary AoE. Visuals apply to actual caster for wild and pet. Original area matrices, 7-cell timed DAMAGE of Gust, Water Gun line and Vine Whip geometry, source Absorb heal formula, projectile sprites and status-specific formulas are not yet faithfully ported. Existing damage formula/cooldowns remain intentionally balanced. No synthetic projectile animation or invented magic ID. Tests assert original source lines, plans, IDs, cancellation, and browser start-time. Next: extract lib/area function.lua and area declarations from packed content, review helper signatures and actual hit semantics, then port geometry and timed damage without breaking KO-first, save, Shiny guard or encounter boundaries.

## 0.1.7 — batch inventory and exact direct visual extraction

The full source inventory is generated by tests/content.cjs as test-results/move-visual-coverage.json (CI BBTK-browser-checks artifact), with one row per original exported rule: original line, manual-reviewed/strict-direct/pending, explicit anchored magic events, distinct projectile calls, unresolved helpers, active/learnset membership and rejection reason. The CI summary MOVE_VISUAL_COVERAGE gives counts and names. The recognizer is deliberately restricted to exact straight-line onCastSpell(cid,target) bodies with known literal calls, never arbitrary Lua evaluation. It distinguishes effect 'none' from the damage base and checks sprite/capture IDs. No unknown flow, area geometry or timed multi-hit is inferred. Explicit magic placement does not establish helper internals or gameplay parity. Manual 12 overrides remain authoritative. Unsupported source keeps previous guarded fallback until proper port. Read source area helper/matrix logs in CI to continue broad area batch; no new source art invented.

## 0.1.8 — area geometry pass

Evidence: CI #23 logged source area matrix declarations and lib/area function.lua, lib/doDamageElement.lua. Source area positions use 1/3 as hit cells, 2/3 as center; relative transforms preserve source east/south/west logic, including reflections. Recognizer now accepts only one caster-centered literal matrix damage call with optional identical-area status helper, max40 affected cells; complex/random/timed/target-centered remains pending. Manual Vine Whip area_3_dir and Water Gun inline 6-cell line are explicit. Cast positioning and damage filter use source geometry, still bounded by offline range/LOS/safe zones/cap8 and encounter category. Non-selected shiny and offscreen farm collateral are excluded. Source area element-impact IDs are separate from area visual; exact helper status effects, original damage formula and delayed damage still pending. Read CI MOVE_VISUAL_COVERAGE for actual counts, not estimates. Codex local art import plan is in CODEX-ASSET-HANDOFF.md.

## 0.1.9 — actual timed damage

CI #24 baseline: 63 explicit visual rules, 12 verified area geometries, 201 pending. Gust now applies damage at seven scheduled tiles (0,200,400,600,800,1000,1200ms) using the source loop in moves.lua lines1167–1190. Odd tiles show 171; no magic projectile ID inferred. Actual wild and companion casts use shared timeline scheduler, not immediate damage. Runtime-only queue validates caster/pet/member/form, world floor, encounter, safe/LOS/range and auto/shiny state, fixed launch position, live occupancy. Balance remains offline: one hit per creature per wave, max8, secondary65%, original activation range, tick granularity, existing damage formula. This is one source-timed move, not full parity. Audit adds all delayed blocks as artifact plus concise sample logs. Source helpers with randomness, multi-hit chains, summons, target position changes, projectile art etc. require evidence/implementation before being claimed complete.

## 0.1.12 — reviewed target timeline batch

Source: packed actions/scripts/moves.lua, CI #25 SOURCE_TIMED_SAMPLE. Fifteen reviewed rules, in addition to previous visual and Gust geometry work:

| Move | Source lines | Damage events (ms: FX, relative base) | Additional magic events |
|---|---:|---|---|
| Shadow Punch |1370–1375|0:127,9|200:152 target snapshot|
| Shadow Claw |1365–1370|0:127,7.5|200:122 target snapshot|
| Doubleslap |2076–2081|0:120,3; 200:none,3|—|
| Ice Fang |1775–1781|0:169,7|200:131|
| Fire Fang |1025–1031|0:145,7|200:131|
| Fire Punch |1031–1037|0:145,8|200:152|
| Ice Punch |1781–1787|0:169,8|200:152|
| Thunder Fang |724–730|0:125,7|200:131|
| Thunder Punch |730–736|0:125,8|200:152|
| Meteor Mash |3208–3215|100:152,12|0:27; projectile25 pending|
| Volt Tackle |751–758|0:125,12|0:114 caster; 200:153|
| Super Fang |2527–2533|300:131,15|0:129 caster offset y+1|
| Triple Kick |918–924|0:121,4; 150:none,3; 300:none,2|—|
| Triple Punch |924–930|0:121,3; 150:none,3; 300:none,3|—|
| Fury Swipes |2165–2175|0:122,6; 500:122,6|—|

Damage events use exact reviewed timing and original target identity. Extra magic events retain cast-coordinate snapshot and do not create damage. Delayed target hits validate current range, LOS, floor, safe area, encounter, live target and caster; no retarget. Split one offline-balanced budget per cast by relative base weights, not original server formulas; passive rounding per hit; status rolled once, exact helper behavior remains pending. One cooldown and transient bounded queue. Gust remains a separate fixed-cell sweep. No projectile sheets imported in this pass.

## 0.1.13 — fixed-origin timed area batch

Evidence: packed moves.lua from CI #30 artifact source-delayed-moves.txt and lib/doDamageElement.lua in CI log. All below use launch-position snapshot in source; direction and geometry are captured at cast. "Flash" is visual-only, separate from area damage art. For wide lines, +1 perpendicular sprite anchor means +x for N/S and +y for E/W. Element helper impact only on hit, not every tile.

| Move | Lua lines | Shape/cadence | Area magic / additional flash / impact |
|---|---:|---|---|
| Dark Pulse |557–583|7 cells, 200ms|none /178 odd cells /none|
| Stickmerang |1235–1258|7 cells, 200ms|none /157 odd /none|
| Energy Ball |1579–1603|7 cells, 150ms|none /189 odd /175|
| Skull Bash |2433–2456|7 cells, 200ms|none /154 odd /none|
| Psyshock |2924–2944|7 cells, 150ms|198 /none /none|
| Toxic |2707–2728|5 cells, 175ms|161 /none /143|
| Water Pulse |3333–3359|7 cells, 200ms|166 /174 odd /174|
| Dark Wheel |595–612|8-cell clockwise ring from east, 80ms|113 /none /none|
| Flame Wheel |1058–1076|8-cell clockwise ring from east, 100ms|164 /none /none|
| Crunch |536–557|cardinal 3, diagonal 2, 250ms|132 /none /none|
| Venom Gale |2814–2836|cardinal 6, diagonal 5, 250ms|131 /none /143|
| Fury |478–502|7 bands of 3 cells,150ms|none /105,106,103,104 odd, offset /none|
| Fire Blast |1002–1025|6 bands of 3,200ms|163 /37,38,39,40 center /none|
| Air Cutter |1300–1322|6 bands of 3,250ms|none /91,92,93,94 offset /none|
| Bulldoze |1626–1648|6 bands of 3,250ms|none /45,46,47,48 offset /none|
| Ancient Power |3138–3161|6 bands of 3,200ms|134 /32 center /172|
| Sludge Wave |2669–2691|6 bands of 3,200ms|161 /none /143|
| Muddy Water |3270–3293|6 bands of 3,200ms|144 /33,34,35,36 each cell /174|

Cardinal rays start at distance1/time0, diagonals distance1/time250. Ring and rays independent of facing. Area schedules use exact reviewed literals, no arbitrary Lua execution. One hit per target per sequence and max8 are deliberate offline balance restrictions, not source repeated-hit parity. Source status helpers remain approximated by existing balanced recipe. Air Cutter source literal 'fly' is not a supported type; preserve actual catalog move type. Other timeline types and native projectiles still pending. Report counts based on CI.

## 0.1.14 — moving-caster and species-conditional area batch

Evidence: actual packed source from CI #31 offline build and CI #30 delayed source artifact. Named masks below verified against moves.lua preamble by tests. In Lua getThingPos(cid) inside the delayed function reads caster's live position. Directional matrix passed to addEvent is frozen; Fury Cutter/Red Fury call getCreatureLookDir inside the delayed callback and are live-facing.

| Move | Source lines | Timing and shape | Art / special branch |
|---|---:|---|---|
| Fury Cutter |390–418|100,400ms; live-facing area_1_dir|91–94 by direction, offset (+1,-1),(+2,+1),(+1,+2),(-1,+1)|
| Red Fury |426–454|100,400ms; live-facing area_1_dir|99–102, same offsets|
| Night Slash |616–629|0,900ms; area_1x1|115 cell art; 95–98 all four offset flashes|
| Magma Storm |1107–1122|0/350/700 and1200/1550/1900ms; area_1x1/M/MM|165/163/164|
| Overheat |1122–1146|7 fixed line cells,200ms|163 per cell,165 odd flash|
| Whirlwind |1258–1270|100/300/500/700ms; captured-dir expanding masks|171|
| Earthquake |1667–1689|17–19 pulses at500ms; live area_2x2 or area_3x3|154; Big Onix branch; interrupted by source status equivalents|
| Squishy Licking |2510–2523|100/400/700/1000ms; captured-dir masks|181|
| Poison Gas |2784–2803|17–19 pulses at500ms, area_2x2|161 cell,143 target; interrupted|
| Psyusion |2963–2976|100/600/1100/1600ms; area1/area2/area3/area1|135/134/136/135; relative weights14/18/16/14|
| Synchronoise |2985–3002|8 live rings every200ms starting100ms; area_1x1/N/NN/NNN twice|134/135/136/133, Ghost/Psychic alternating|
| Hydro Cannon |3215–3250|6 fixed bands every200ms|174 cells/impact,41–44 flashes; 5-wide and two lateral flashes Blastoise/Shiny Blastoise, otherwise3-wide single flash|

The repeated phases use one offline damage budget per target, split by relative phase weights; type-specific budgets in Synchronoise, passive rounding per impact. This is deliberately not original damage totals, source probability/status helper durations or arbitrary Lua execution. Source 17–19 recursive pulse distribution (17 with probability1/3,18 with4/9,19 with2/9) sampled at launch; exact RNG call ordering differs. Interrupted/evaded pulses do not award missing damage. At most8 unique foes per cast, existing safe/LOS/shiny/encounter guards. Native FX cap40 may omit earlier art in larger phases (48/44 cells); all eligible cells evaluated for damage. No projectile art added.


## Native asset extraction v1 — 2026-12-01

Separate asset branch exports all37 projectiles,75 literal/NPC/Rest outfits and223 native animated map items, with original layer/frame/pattern data, checksums and previews. See [NATIVE-ASSETS-V1.md](NATIVE-ASSETS-V1.md). Not loaded in runtime yet; projectile/helper pending mapping counts do not change. Dynamic look helpers and source durations remain unresolved. No source file was modified.


## Runtime integration0.1.25

Native item/outfit packs are now loaded by build/bootstrap and precached offline.258 animated map/interactive IDs render all original frames/layers/spatial patterns;473 native outfit looks available,87 genuine AnimateAlways idle flags. NPC movement uses source speed/interval with an offline home/approach bound. See NATIVE-WORLD-ANIMATION.md and generated/native-world-coverage.json; extraction-only notes above are historical. Projectile/helper skill gaps remain explicit.
