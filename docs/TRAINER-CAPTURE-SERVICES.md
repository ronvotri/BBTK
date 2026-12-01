# Character, capture and town services — 0.1.29

## Owner-facing changes

Character information joins the upper icon shortcuts. The character window contains wardrobe, rope and inventory icons plus owned bag-upgrade icons. Rope/bag equipment is filtered from the consumable grid, not removed from inventory; equipping a bag expands the visible empty-slot grid while preserving all previous items. Wardrobe progression and native outfits remain unchanged.

An assigned quick ball toggles one active slot. Switching to another ball replaces the prior activation; successful/failed throws keep it active while stock remains. Potions do not deselect it. Cancel is labeled Hủy ném. The manual Ném bóng action uses the selected catchable KO first, otherwise the closest visible same-floor, unobstructed KO within5 tiles. A direct map tap still selects a particular fainted body, including when a living actor overlaps. Living targets never consume a ball; no automatic throws or automatic Shiny attacks. Existing per-body one-attempt,45s KO timeout and real success/failure animations are retained. Opening a conflicting mode, slot reassignment or importing JSON cancels the transient aiming state.

Recovery/shop navigation buttons live on the map. A bounded weighted route search chooses the nearest reachable service, respecting collision, water, gates, NPC/wild occupation, diagonal corners and source stair transitions. It plans at most50,000 expanded nodes, yields to the UI, and cancels when the map is closed/world changes. It never teleports the player to the NPC or accelerates walking. Manual movement/Escape/map input cancels the route. Travel modes and gym battles must end before navigation. If blocked en route, retry rather than bypassing the obstruction.

## Mark buildings and original price evidence

Six source shop buildings now expose lower item counters and upper Pokémon counters. Three upper Mark placements already existed; three clerks were added on existing clear upper-floor tiles. One source upper room at the1170,727 shop had no staircase; two original ladder sprites (server1386/1385) provide a web-only connection with separate safe landings. The source OTBM, NPC files and D:/3rd bbtk lvl are unchanged. Machine locations and stock: [generated/town-services.json](generated/town-services.json).

The current NPC-sale stock is deliberately the two verified original scripts: sell magikarp.lua removes50,000 source money units (500 local xu); sell eevee.lua removes4,000,000 (40,000 xu). The existing local original-NPC currency adapter divides by100. Source lib/bbtk function.lua doMakePokeBall defaults to level5. No invented rare/legendary stock. Purchases require the upper clerk's proximity, finite funds and valid species; failed transactions roll back, a full six-member party sends the purchase to PC, and purchase does not unlock the defeat-only Dex. Original Heather/buy pkm.lua services remain separate; this new counter sells to the player, not their party to the NPC.

## Assets and verification

Current original ride/fly/Surf mappings:19/17/38, all74 sheet references exist. Only4 of38 native Surf sheets have multiple frames; remaining poses are genuinely static in that source. The owner additionally supplied PelipperTown.Mod; [PELIPPER-ASSET-AUDIT.md](PELIPPER-ASSET-AUDIT.md) records flattened trainers, movement clips, rider offsets and source notices. No new Pelipper/Stardew artwork was imported or published by this UI update.

Logic and headless mobile browser checks cover exclusive ball activation, both capture outcomes, alternate-ball consumption, final-ball disarming, live rejection, real gear counts/slots, wardrobe placement, narrow header bounds, source stock/PC/atomic rollback, nearest reachable route, an actual upper-to-lower shop route, original/new ladders and non-Delia healer selection. Physical-phone testing remains separate. Full npm test, npm run test:browser and CI/deploy are required for release. Skill-rule mapping remains222/264 (42 pending); exact owner Android terrain stripe remains unconfirmed, see COASTLINE-AUDIT.md.
