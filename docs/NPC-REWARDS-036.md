# Original NPC reward art and bag service —0.1.36 candidate

Read-only review found Time Maker's stage7 Mew bag (server13106/client10143) absent from the runtime image selection even though its reward rule exists in the original Lua. The source has one genuine32×32 frame. The isolated feature/source-npc-rewards-036 branch extracts that frame, native sprite IDs and DAT flags, source checksums/preview,22 Rikando bag IDs and all23 exact XML container capacities. The compact payload is checksum checked by build; raw source and library remain excluded from Web. Existing item/outfit/projectile namespaces are unchanged.

## Runtime and NPC paths

- Inject only the missing Mew image. Classify22 original Rikando bags and Mew's reward as usable bag equipment, preserving actual inventory. Capacities come from XML; old four bag upgrade balances and larger existing save capacities are unchanged. This is the existing offline whole-bag upgrade adapter, not a recreation of the original nested-container engine.
- Rikando's selector previously sent only an alias; the original Lua needs `buy <alias>`. Send the proper command and show the selected source sprite,5-diamond price and capacity. All22 offers remain sourced from the original table; no free-form chat is restored.
- The original Rikando balance test used `>5` despite advertising5. Repair the local execution copy to `>=5` and clear the previous item/quote on a new purchase lookup. Keep source scripts immutable and assert expected patch anchors.
- Time Maker keeps the original stage6→7, Coliseum level210 condition, one Mew bag and title. The fix makes its earned reward visible/equippable; it never grants the mission or item automatically.

## Checks and limits

Unit checks compare source hashes with the existing original-library archive, compare bag sizes with original item metadata, DAT sprite vectors/flags and PNG/preview hashes. The browser suite covers all22 original Lua purchases at the exact price, actual UI selection/confirmation/sprite decode, stale/duplicate quotes, source reward below/at level210, repeat rejection, real Mew icon/equip, larger old capacity retention and save1 reload. Full local/browser/CI and actual-host offline checks are publication gates. Source preview is visually inspected, no replacement art or invented animation.

The185 unregistered monster XML were also enumerated by actual registry paths in generated/unregistered-monster-files-036.json. They are files, not185 unique new species or185 unimplemented Pokémon: the set includes NPC copies, Shiny/special copies, Gen1 legends, Gen2 and a few later-generation names. Current Kanto gameplay scope is unchanged.

Exact runtime/CI/deployment evidence is recorded in HANDOFF/CODEX-NEXT. Source-limited missing quest placements, wardrobe writers, engine/audio/addon/Surf frames remain separate. Headless viewport tests do not certify physical phones.

## Hugh source trade branch

The same batch exposes Hugh's24 original loot purchase rules through a structured material/quantity/sell-all UI and real source item icons. Prices and ASCII aliases are extracted from hugh.lua on the isolated asset branch. Fix only the local source execution copy: the Gyarados-tail name field is a malformed string instead of an alias table, and substring `hi` greeting interception prevents sales of names such as Hitmonlee/Hitmonchan. Use the alias table and exact greeting, leaving raw Lua unchanged. Original inventory/money API rollback protects wallet overflow.234 focused checks now include all24 original individual/sell-all transactions and actual Hugh controls; portrait/landscape bounds are checked separately.

## Verified publication

Runtime5cb13fdfd8c4a93d27f3569f02c84f3a56b6e463 passed exact-head full CI122 (46973645583). Full local group logic/browser passed on77d0594; final label-only mobile cleanup and235 focused checks passed on5cb13fd. Restore original Mew-bag sprite/reward equipment at Time Maker stage7/level210,22 Rikando purchases/23 source bag capacities,24 Hugh individual/sell-all transactions and native previews. Actual-host235 focused checks,23 public hashes, source sprite/mobile visual review, save1 reload and offline reload passed. Production841753bd updates the owner-authorized old URL https://bbtk-web.pages.dev/. See NPC-REWARDS-036.md and generated/npc-rewards-validation-036.json. Source assets isolated on feature/source-npc-rewards-036/5697e59, source read-only. No main merge, tag or version bump.185 unregistered XML are enumerated files (56 NPC,74 Shiny/special,12 legend-folder,43 other), not185 missing species; Kanto scope remains.


## Shop and bag presentation

- Túi đồ has a Túi trang bị filter. Equipping a bag expands the displayed grid while retaining the item and any larger prior capacity. Old saves can retain a capacity without an equipped bag name. Mew Bag provides 64 displayed slots. The offline inventory still accepts items beyond that grid.
- Lower-floor Mark uniforms use six distinct body palette colors from the original outfit mask. Stock begins with five basic items and grows with the four local gym badges. Boost Stone retains the separate Eltie requirement. The purchase filter groups available items and the sell tab shows only eligible items in the player's bag.
- Upper-floor Heather accepts Pokémon from the party or PC. Both sources use the same quote and ownership, proximity, lock and wallet checks. Selling from the PC leaves the active party intact.
