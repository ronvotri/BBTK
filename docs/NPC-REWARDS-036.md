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
