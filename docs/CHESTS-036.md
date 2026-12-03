# Full original-map chest audit — candidate0.1.36

Latest owner follow-up: [Venom and full-GYM outfit](OWNER-QUEST-RESTORATION-036.md). Existing chest1273,964,9 is now owner-confirmed Venom through a web-only binding; original OTBM still lacks UID55003. Outfit132 has the owner's all-current-Gym-badges rule; original writer remains unverified. Earlier blocked statements below describe source/history, not the new runtime status.

Parent788bf45 passed CI101 (46887263355), deployment skipped. Continue draft PR15/feature/quest-chest-town-return-036; main/package remain0.1.35. No release, merge or deploy.

## Scope: all containers, not only Venom

Read-only scan of the entire supplied data/world/poke.otbm (SHA256dbb51b8fd94ee19023af3ab997d7fe6e369eef158f226c3c476d5cd1c8ccd25c), data/items/items.otb/XML and actions.xml. Source import isolated on feature/source-chests-036, commitd2943a9 (gameplay cherry-pick3ee61fa). Source files unchanged. assets/map-chests-036/manifest.json retains source hashes; container-inventory.json lists every original root container, reference-only and excluded from dist. Only4617bytes of compact chest/action evidence are added to the runtime data pack.

The scan reads1,484,333 nodes/282,892 item nodes, preserves nested item hierarchy and decodes every encountered item attribute (no unknown/truncated attributes). There are1,812 root containers, all with zero saved child items in this map revision. Most are barrels, bookshelves, furniture or depots; they are not all reward chests. Original names/OTB container groups identify9 chests and11 boxes;10 boxes belong to already registered Boost machines. There are6 unbound empty chests and1 unbound empty wooden box. No reward items are fabricated for these containers.

OTBM count/depot/charge field widths follow the [upstream format declarations](https://github.com/otland/forgottenserver/blob/master/src/iomap.h) and item attribute serialization, checked against this actual file. Parser fixtures cover count15 as one byte, depot10/charges22 as two bytes, strings containing fake UID tokens, and rejection of malformed/unknown/duplicate attributes. This format reference does not certify an unavailable original BBTK engine. npm test now invokes a small Python3 standard-library parser test (python on Windows, python3 on CI); no runtime Python/server is required by the game.

## Every registered UID quest

| UID | Original position X,Y,Z | Existing source rule / current test |
| --- | --- | --- |
|55000|1001,1048,8|Pewter: level>=36;10×2146,50×2160,30000 trainer XP; return home. Existing real-map gate/reward/reload checks retained.|
|55001|1063,523,11|Desert: level>=41;30×2645,50×2160,40000 trainer XP; return home. Existing real-map checks retained.|
|55002|1024,1092,11|Ice: one-time skiing storage55002. No extra wardrobe unlock invented.|
|50004|907,589,5|Valley/Charizard Heart marker: level>=61, storage<2;1×2353 and storage2. New real-map level/capacity/exact-capacity/duplicate/reload checks.|
|50013|1316,911,10|Dive/ship chest: mission storage1->2, no item/XP/cash award. New real-map prerequisite/completed-state/duplicate/reload checks.|
|55003|Absent in original map|Venom registration/Lua exists; logic tests retained, no placement invented.|
|1000|Absent in original map|quest/000.lua creates a named item but never sets pkname, level or boost; it is not a complete Pokémon reward definition. Unsupported/unplaced.|

All7 registered UID placements match the existing content export, including both genuinely absent UIDs. The two other placed map UIDs60003/60004 are not registered chest actions and are not converted into rewards. quest/dark abra.lua is an existing item8771 quest action, not an additional chest placement.

## Newly inspectable empty containers

| Kind | X,Y,Z | Server item ID |
| --- | --- | --- |
|Chest|1080,354,11|1752|
|Chest|1157,663,8|1748|
|Chest|1172,665,6|1740|
|Wooden box|1340,742,5|1738|
|Chest|1332,744,4|1748|
|Chest|1245,830,7|1740|
|Chest|1273,964,9|1748|

Previously none had a registered map action, so clicking ignored the container. The source-backed fallback now permits adjacent inspection and reports an empty chest/box. It does not add items, coins, loot receipts, quest storage or a one-time reward. Repeat inspection/reload remains empty. Live source tile art, floor/range and token checks remain mandatory. Existing quest, Boost, computer and placed-furniture actions retain priority. Source collision, map graphics, spawn density and source registrations are unchanged; no fake open-frame animation.

## Reproduced defects corrected

Charizard Heart previously set storage2 even with2353 already at999999; addItem clamped the stack, losing the award permanently. It now refuses before setting the storage, accepts the last free slot, and grants exactly once. The actual source level comparison is >60, despite the older dialogue saying60.

The old UID1000 adapter invented an Elite Hitmonlee level100/boost50 reward from an incomplete source description. It is quarantined instead of presented as restored. No placed chest uses this UID and no existing save/member/chest history is removed or reset. If a legitimate original placement/complete reward definition is supplied later, restore it from that evidence.

## Verification

Baseline npm test passed on parent code. tests/map-chests.cjs compares complete inventory/payload checksums, all quest placements against content, and excludes the large reference inventory from dist. tests/map-chest-parser.py exercises binary attribute edge cases. tests/map-chests-browser.cjs uses every actual chest/box candidate:7 empty-container inspection/repeat/reload/range/floor/stale checks,10 existing Boost action priorities, Charizard Heart capacity/gates, Dive mission state, blocked incomplete UID1000 and the actual canvas click dispatcher. Existing tests/quest-return-browser.cjs retains Pewter/Desert/Ice real action reward/reload checks; synthetic Venom tests remain distinct from playability.

Full integrated npm test and npm run test:browser passed locally in headless Edge. The Python3 strict-parser fixtures and controlled0.1.30 JSON/save/SW update/reload passed. Own CI pending push. No physical-device or uninterrupted walking-route certification: tests use QA relocation to legal approach tiles on the real map. No new30-minute endurance claim. Official live web remains unchanged.

This covers the supplied map revision and source registrations, not a different historical/server-persisted map. Other source limits in SOURCE-HELPERS-036.md remain open; the absence of a chest definition or award route is not filled with invented loot.


CI102 follow-up: full earlier logic checks passed but the new inventory hash assertion failed because Windows export used CRLF while Git checkout on Linux used LF. Exporter now writes explicit UTF-8/LF bytes; .gitattributes pins chest JSON to LF. Exact checksum assertion retained, with an added no-CR regression. Source payload and gameplay unchanged; new head requires its own CI.

CI103 run46893894363 on c0e54be9fe7b860624b6b6d37e48663d3afce694 passed full logic/browser after the canonical-LF correction; deploy skipped. CI102 remains a recorded failed predecessor.
