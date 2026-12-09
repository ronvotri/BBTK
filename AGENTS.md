# Project rules

- Keep gameplay fully local: no server process, accounts, sign-in or mandatory network.
- Owner performance requirement 2026-12-07: optimize the Android port and full-quality renderer before considering quality tradeoffs. Keep lighting, effects, resolution, gameplay cadence and all current visual features enabled by default. Treat physical RG Cube/Retroid FPS as unverified until measured; diagnostics must be local-only.
- Preserve save schema version 1, previous JSON imports and localStorage key `pokebbtk-standalone-v001`.
- Preserve mobile portrait/landscape controls and simultaneous joystick + skill touch.
- Keep development QA scenarios out of the production HTML. `node tools/build.mjs --qa` creates a separate QA file.
- Run `npm test` for logic changes. Run mobile browser checks for touch/layout changes; distinguish emulation from physical-phone verification.
- Preserve asset credits. Do not add credentials, original user databases, saves or private signing material.
- Use headless browser testing; do not control the user's mouse/keyboard or foreground apps.
- For quest, NPC dialogue or journey-journal work, read [the quest guide](docs/QUESTS.md) before editing. It maps the current runtime and tests to relevant upstream game-development skills.

- Preserve the owner's KO-first capture flow: wild Pokémon remain visibly fainted on the map and can only be caught after defeat. Never silently restore catching living Pokémon.
- Default trainer walks without a mount; use the original default trainer art rather than outfit 128 (Arcanine rider).
- Upper floors show loaded lower floors with a light gray tint; avoid restoring a solid black backdrop outside the current room.
- Keep six translucent circular quick-item slots separate from six combat skills; use the same real bag counts and persist assignments in save v1.
- Owner correction2026-12-04: living Pokemon have ground shadows; fainted Pokemon have none. Keep the selected pale-red target ring for manual capture. Preserve integer output tile pixels and snapped camera projection on mobile.
- Minimap opens the local full terrain map. Web/Windows fullscreen is an explicit Settings action. Owner correction 2026-12-06: Android APK starts immersive by default and restores immersive state on resume/focus, while retaining explicit exit in Settings. Never reload mid-combat for updates.
- Bag, party and owned-Pokémon information are independent windows. Keep compact icon shortcuts and icon-only square skills; do not restore the permanent four-action button block.
- Capture UI requires an assigned ball slot and an explicit manual tap on a fainted Pokémon or the Throw button (selected KO first, otherwise nearest visible eligible KO). Never auto-throw. One ball type is active at a time; repeated manual throws keep it active until empty/cancelled or a different mode is selected. Preserve original success/failure animations and reject living targets without consuming balls or starting combat.
- Pokédex entries unlock only after defeating that species, persisted in save v1/story; selection/ownership alone must not unlock them.
- Party button on the left opens only owned party portraits in circles (up to six), with level and HP percentage, no name rows. Avatar/facing-pet action opens owned Pokémon information; browsing another member does not switch the active member.
- Auto combat is opt-in and never resumes from a save; check nearby shiny before any automatic cast/basic/pending hit and cancel on detection.
- Preserve eight-direction movement/pathfinding, corner collision guards (owner update: allow two valid dry endpoints to meet diagonally between two static blocked tiles; keep actor/gate/water/floor guards), diagonal speed normalization and continuous movement interpolation.

- Current move budget: at most six active plus four passive, ten total. Extra original moves are reference data, never hidden passive bonuses. Keep the sixth quick slot and migrate old five-slot saves without losing assignments.
- Owner update2026-12-04 supersedes the old pace: walking is375 ms per cardinal tile (two thirds of the former250ms speed), diagonal multiplied by sqrt(2); do not restore the fast145ms pace. Pokemon traversal uses canonical Pokedex Speed relative to60 at the human pace, times individual size speed factor.
- Full map opens closer at the player,60% terrain opacity, revealing only explored per-floor areas persisted in save1, with rounded transparent terrain, floating controls and gameplay HUD hidden while open. Bag uses independent category tabs, an item grid and selected details; no aggregate Pokéball count in its header. Hide evolution triggers/stones from the bag grid; eligible owned-info actions perform evolution with real item/level gates.

- Current UI uses neutral white/gray surfaces and dark text; keep semantic HP/status colors. Never restore the dark blue theme without an owner request.
- Layout must fit the visual viewport, including wide coarse-pointer devices (>900 CSS px), browser zoom, rotation and safe areas. Verify every skill/item and joystick bounds, not just document overflow.
- Show every actual loot receipt with item/count; burst notifications queue and a bounded history persists. Do not replay old toasts on reload or report items that were not received.
- Captures beyond six go to save-v1 story.box, never fail only because the party is full. PC terminals are the three real computers upstairs at Oak (floor6); proximity is mandatory for withdraw/deposit/swap. Preserve members and recharge; never deposit the last party member.
- Mark uses a dedicated transactional shop, original numeric prices and supported usable stock. Keep real per-ball stacks and native animations. Reject unaffordable/invalid trades atomically.
- No legacy free-text NPC chat or duplicate original-conversation entry button. Quest NPCs expose a contextual quest action and marker; keep the original local Lua progression behind the clean choices.

- Farm/auto target acquisition: max five tiles, same floor, line of sight, actual canvas visibility. Keep manual selection and special encounters separate. Preserve stable forward/reverse cycling and do not re-sort existing targets on every click. Do not silently invent item/NPC animation frames or treat a list of effect IDs as a source skill timeline.

- Reserve original capture effects for actual capture events only. Use ballRules oncatch/onfail, known exported capture IDs and matching sheets; quarantine ID21 reported at doors. Reject these IDs in generic nativeEffect/rendering and skip them in move candidates. Normal door open/close must not enqueue magic/capture FX. Never use a capture effect as a placeholder for an unknown skill.

- Manual input may slide along a free intended axis and sidestep one isolated obstacle only with clear forward cells. Never bypass destination walkability, dynamic corner blockers, NPCs, live wild, gates, special actions, water or floor transitions; the owner-requested two-static-blocked-side diagonal passage uses the shared diagonalClear rule for manual/path/actor movement; no assist on auto-path. Step timing follows actual step distance and world.clock, never full diagonal delay after a failed collision. Preserve simultaneous touch skill input and use bounded retry/dead-zone hysteresis.

- Keep animation time local to each actor action/hit, begin one-shot sprite at frame0 and face intended target; preserve fainted pose and save-v1 isolation. Do not claim lexical source audit is a complete Lua timeline. No baked loading bar in artwork; wait for owner's official thumbnail before integrating.

- For source-reviewed moves, preserve source caster/target placement, direction offsets, visual schedule and verified target scope. Keep distance-shoot IDs distinct from magic IDs. Delayed visual events must not draw before born or launch from removed casters. Do not claim visual timing is actual multi-hit damage or source-area parity.

- Maintain complete per-source-rule coverage inventory; distinguish explicit visual mapping, projectile/helper pending, area/timing pending and full gameplay parity. Only recognize exact straight-line literal calls in batch parser; reject ambiguous flow, missing/reserved magic sheets and unknown arguments. Do not count projectile metadata as rendered art or expand active slots silently.

- Source area geometry: honor 1/3 hit, 2/3 origin, exact source direction transforms, and cast positioning; preserve offline safe/LOS/range/cap8, special encounter isolation, no unselected shiny collateral, and farm visibility. Literal single-area plans only; do not infer complex/timed/random helpers. Keep local source asset extraction on a separate branch.

- Timed combat events use world.clock and bounded runtime-only queues, never wall-clock timers or save fields; preserve fixed launch geometry, live target occupancy, identity/floor/encounter/safe/LOS validation, auto/shiny cancellation, offline damage budget and one cooldown per cast. Do not infer unknown delayed Lua behavior; inspect source first.

- Official loading art supplied by owner: assets/bbtk-loading.webp. Preserve full 16:9 artwork and embedded Vietnamese title/credit. No added progress bar or fake delay; display during startup, remove when first game frame ready. Use content-hash + offline precache; do not crop on portrait or block startup if splash fails.

- For reviewed target timelines, separate explicit position-snapshot magic from real delayed target hits. Split one balanced damage budget by source weights (existing passive rounding per impact), roll status once and spend cooldown once; revalidate original target and caster, never retarget or reward a KO twice. Keep Gust cell sweep independent; retain reserved capture guard and report missing projectile/helper art/logic.

- Fixed-origin timed area plans: cache relative geometry by reviewed rule and direction; sourceCastPosition must ignore visual-only offsets. Distinguish tile magic, visual-only flash and hit-only elemental impact. Keep one hit/creature/max8 per sweep, bounded scheduler and existing safeguards; do not count source status/helper behavior or conditional species branches as restored unless implemented/tested.

- Moving-caster area plans: distinguish live origin, frozen direction and live direction from actual Lua callbacks; explicit reviewed matrices may use up to64 cells without relaxing automatic parser cap40. Group phase occupancy once; repeated impacts use bounded per-target weighted budget, one status roll, max8 distinct foes. Resolve Hydro Cannon twin / Big Onix radius by actual caster species, never by move name alone. Bound source recursive pulses and preserve interruption; disclose native art queue and helper limits.

- Owner target-lock requirement: Other tap/7/hold-menu, valid point or environmental order and Blink must not erase the existing valid combat/capture target. Stop auto and pending combat independently; field hold supersedes movement/attack until intentional cast/retarget/auto, preserve invalid-target/floor/KO/travel/explicit cancel guards. Do not auto-reselect a different target merely to hide this bug.

- Character information is an icon in the upper shortcuts. Wardrobe and rope belong to the character window as icons. Owner correction: unworn Pokébags remain in the bag. The worn bag is a character equipment slot; equip consumes exactly one inventory copy and replacement does not return the old one. Preserve other items and migrate legacy worn/inventory duplication only once.
- Map recovery/shop shortcuts find the nearest reachable service using real collision and stairs, with manual cancellation. Mark lower floors sell items; upper floors host Heather (original look160, buy pkm.lua) buying Pokémon from the player, never selling Magikarp/Eevee. Require explicit confirmation, quoted-price agreement, identity/proximity/lock/wallet checks and retain at least one party member. New source-map overlays stay web-local and must not alter original game files.

- Preserve source wild level ranges/respawn RNG, quote-aware mspawn peace-list parsing and first-tick passive classification. Source catch uses discrete ball.lua rolls/exclusions, retaining the documented active-companion level adapter and offline combat budgets. Keep source179-cell block additions. The available local revision currently verifies four Gym reward/state pairs; the owner reports a fuller server set. Audit actual reward/NPC registrations instead of treating the fixed Web count as complete history; do not invent unverified badges.

- Owner correction: selected target is a flattened ground ellipse under the Pokémon, thin pale-red translucent outline (17×6 world radius, 1px world stroke), not the former upright yellow circle. Draw it before the creature art.

- Native wardrobe uses source XML ownership gates and four original mask channels. Do not grant quest-only outfits for free or invent addon frames; all88 wardrobe looks in this DAT have one Y pattern. Keep the large original-library/source-spells reference archives out of the browser payload/precache. Preserve original default trainer159 until an explicit outfit/sex choice.

- Owner update2026-12-03: existing Poison cave chest1273,964,9/SID1748 was explicitly confirmed as Venom by screenshot. Keep the fingerprint/native-art guarded web binding and original55003 reward gates; do not edit source OTBM. Outfit132 unlocks with all current verified sourceRules.badges (four currently), preserves legacy save1 and never auto-equips. This is an owner rule, not a discovered source writer. Other23 pending outfit gates stay unchanged.

- Owner update2026-12-03: character selection must preserve the existing save1 as an independent profile. Full exploration granted to the privately converted owner character must never become a global map unlock. Red SID2589 terminals are item depots, separate from Pokemon PCs; preserve range/collision, stack counts and bound-ball ownership. Private character conversion was explicitly authorized; never bundle the database, account/login fields or private character saves in Git/Web/CI artifacts. The owner authorized publishing this tested batch to the existing URL, while Git main remains unmerged.

- Keep rope/evolution items out of both bag and depot item grids. Do not delete counts. Reject new deposits; legacy depot holdings need an explicit guarded recovery path so character tools/evolution remain usable after old-save import.

- Owner update2026-12-04: use canonical Pokemon dimensions against a1.7m trainer, preserve art aspect/feet and logical source collision. Captured individuals retain sizeScale0.85–1.15 through PC/evolution/save1; legacy owned Pokemon default1.0. HP multiplier=sizeScale, movement speed=2-sizeScale; no damage/cooldown bonus. Dragonite Hyper Beam active/Sky Storm passive/Twister unchanged. While mounted hide combat/item dock; Fly shows up/down/landing and Surf/Ride shows dismount only. Owned skill rows open accessible details.

- Owner update2026-12-04: Lick/Bite/Crunch need adjacent contact. Sleep-inducing moves occupy active slot6 with other moves shifted forward; Snorlax Rest is slot6/Sleep Talk passive. Depot removes instructional paragraphs and keeps useful grid height in landscape. Pokedex has independent scrolling landscape panes and portrait list/detail navigation.

- Owner update2026-12-04: player has a ground shadow. Startup character cards preview each profile's own saved native outfit and mask colors, without mutating any character or granting wardrobe ownership.

- Owner correction2026-12-04: use original native DAT/SPR Pokemon pixel dimensions as the world-art reference, scaled only by individual0.85–1.15. This supersedes Dex-metre rendering, doubling and coiled-body estimates. Preserve actual Dex numbers for information and all size/stat/save values. Fly travels3x the Pokemon's normal movement; latest owner correction hides flight shadows completely. Full-map player marker shows actual XY on every viewed floor without revealing unexplored terrain.

- Latest owner range correction2026-12-04: sizeScale is0.90–1.10, with corresponding ±10% HP/speed. Generate900..1100/1000; clamp valid legacy0.85–1.15 individuals to the new boundaries without rerolling. This supersedes earlier ±15% entries.

- Owner controller update2026-12-05: left stick moves; right stick is a virtual cursor, R3 Other. Hold right trigger (ZR/R2/RT) for six items, quick tap for cursor click with no click on item-chord release. Hold left trigger (ZL/L2/LT) for six window shortcuts. Hold L3 for owned-party quick selection; cancel/focus loss/disconnect never commits a choice. Standard positional mapping supports Xbox/Switch/PS labels. Controls editor has independent keyboard/pad drafts and explicit Save/Cancel/Defaults; never apply an unsaved remap or reset an unrelated legacy binding.

- Owner clarification2026-12-06: R3 performs Other and a left click at the virtual cursor in one press. On the game canvas arm Other then consume that same map tap; in menus click the pointed control without arming a field order. Held R3 does not repeat. Keep right-trigger quick-click/items and left-trigger+R3 field menu.

- Owner controller clarification2026-12-06: preserve shoulder/trigger bindings. An explicit item-layer+slot press for a ball issues one manual KO-only throw (selected eligible KO, otherwise existing nearest eligible target). Holding/releasing never repeats. Touch/keyboard quick-ball selection retains aiming; consuming ordinary items and both shoulder slots remain supported.

- Owner menu-controller correction2026-12-06: shop/storage and other windows use visible focus with left stick/D-pad, held directional repeat and edge-only confirmation. L1/R1 switch buy/sell or bag/storage; L2/R2 change Mark categories or Heather PC pages. Keep quoted sale confirmation, real transaction guards and save1. Square handhelds show lists and transaction actions together. Do not force the virtual cursor on menu entry; deliberate right-stick movement may enable pointer fallback. Preserve combat trigger layers.

- Owner density correction2026-12-06: remove instructional footnotes from shop/storage windows. On square handhelds use compact two-column grids in each pane, with at least four visible Pokemon per side; apply the same density to items. Keep essential item/level information, explicit trade actions and real transaction feedback.

- Owner Android controller report2026-12-06: PC chord success is not proof of handheld support. Decode both Android6/8-axis bipolar trigger layouts (2/5 or3/4), preserve standard and explicit zero-rest profiles, normalize analog values and use press/release hysteresis. Trigger chords must never fall through to ordinary skills. Main-menu tabs and control-editor tabs/categories must navigate via controller with visible focus, preserving unsaved remap drafts. Physical RG Cube remains unverified until owner testing.

- Owner2026-12-06 native continuation: use the existing BBTK Actions signer/secrets and immutable public pins; never regenerate. Game version stays0.1.35, internal build may increase. Keep candidate update feeds disabled until package delivery is approved and tested. SDK/runtime downloads on Actions are authorized. Official lighting defaults on with persistent per-character settings; retain explicit provenance of the OpenTibia reference clock and a performance toggle. Native/emulated tests do not certify RG Cube L2/R2 hardware.

- Owner update2026-12-06: Android controller works on owner hardware. Owner explicitly approves enabling/publishing the signed native update feed and existing-release package delivery. Automatically check/download updates; installation remains explicit Android system confirmation and safe-save guarded. Preserve signer, origin/schema, game0.1.35, no main merge/new tags/Web deployment.

- Owner2026-12-07: experimental Shiny1% natural spawn/respawn, all supported species with real mapped art, persistent shared quality10..30 (HP/ATK/DEF/SPATK/SPDEF bonus, exact CD reduction). Keep ordinary traits, size, catch rules and save1; retain power across PC/evolution. Aura cached from real sprite colors, no heavy shader. Do not publish incomplete art coverage or failed QA. See docs/SHINY-OWNER-040.md. Upgrade item and new passive probabilities are proposals pending balance approval.

- Owner clarification2026-12-07: passive must reuse existing original skill Lua-derived behavior, animation, conditions, range and cooldown. Do not invent replacement effects or global category proc rates; review actual source triggers and share dispatcher, unresolved moves stay pending. Lighting follows same saved game clock for all influence values, dawn05:00–07:00, dusk17:30–19:30; 50% means half darkening, not constant50% brightness. Keep native DAT sources, cave independent and Flash unchanged. Preserve clock epoch and preference values.

- Shiny art recovery: use verified named original XML/Lua look mapping and DAT/SPR archive pixel provenance via tools/pack-shiny-outfits.cjs. Never infer by adjacent ID or use ordinary sprite as Shiny. Build audit reports exact source and missing/conflicting names; preserve original compressed pack and block release until coverage and QA are verified.

- Raw vocation.lua suppresses player-owned learned attacks (per0); designated passive slots use intentional offline companion per1 exception. Preserve verified Lua chance, XML chance/interval and active effect/cooldown; no extra slots. Unique canonical registered Shiny XML look may disambiguate repeated pose name aliases; report unresolved conflicts.

- Owner decision 2026-12-07: BBTK must not solicit or accept donations through the game. No donation buttons/icons, payment links, QR codes, bank/payment details, copy-payment handlers, or other real-money support calls to action in Web, Android or PC builds. Preserve free offline gameplay, ordinary credits and the community Discord link. Do not restore monetization from old UI or source archives. Verify production HTML and settings regression before release.

- Owner2026-12-09 Portable2: use the three-action menu, preserve Cloud 02 build/update semantics, protect all working maps/spawns/NPCs/saves. Source/Server-Editable is the explicitly marked source copy for backed-up exact level XML/registry repairs; Original-Source and original D:/E: evidence remain read-only. Preserve verified Build18/Safari gameplay and approved map snapshots across future Web/native builds. Owner authorized updating the existing Web after full QA; no Git main merge, version/tag change or unverified native binary/feed publication. Broader unsupported terrain/quest edits must remain explicit, never bypass validation.
