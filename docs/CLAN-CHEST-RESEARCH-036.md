# Clan wardrobe and missing chest research -- 2026-12-03

Latest owner follow-up: [Venom and full-GYM outfit](OWNER-QUEST-RESTORATION-036.md). Existing chest1273,964,9 is now owner-confirmed Venom through a web-only binding; original OTBM still lacks UID55003. Outfit132 has the owner's all-current-Gym-badges rule; original writer remains unverified. Earlier blocked statements below describe source/history, not the new runtime status.

## What the owner's clue establishes

The 24 locked male/female outfit pairs are not one uniform quest category. Eighteen pairs, in nine families, have original clan names. This is a useful correction to the earlier generic "24 quest outfits" label. XML `quest` means an ownership storage gate, not a declaration of a playable quest.

| Family | Base storage | Advanced storage/title |
| --- | ---: | --- |
| Seavell | 111 | 112, original spelling Sealvell King/Queen |
| Naturia | 113 | 114, Keeper |
| Orebound | 115 | 116, Hero |
| Raibolt | 117 | 118, Legend |
| Psycraft | 119 | 120, Enigma |
| Wingeon | 121 | 122, Dragon |
| Malefic | 123 | 124, Lord/Lady |
| Gardestrike | 125 | 126, Champion |
| Volcanic | 127 | 128, Master |

Six other locked pairs are Rocket110, Pokemon Collector129, Witch/Dracula130, Cat/Skull131, Pokemon Master132 and Bride/Groom137. They must not be presented as elemental-clan outfits.

The actual local `bill.lua` has17 distinct elemental promotions (plus leaf as grass alias). It requires level70 and Vaporeon/Jolteon/Flareon dex storages, changes vocation, writes60001 and gives a type-specific Pro Box. It contains no direct grant for the above outfit storages. Local `quests.xml` defines Elite Four, Eltie, Shiko and Athena; no nine-clan rank chain is declared there. This does not prove an unavailable engine could never react to a vocation change. Do not map17 elemental vocations onto nine clan families without evidence.

The portable wardrobe audit now identifies18 clan-named pairs and6 other pairs while retaining all ownership/purchase guards. This is classification, not new entitlement or a new task system.

## Public source comparison

The [pinned public clan helper](https://github.com/amoxicilinaaa/server/blob/a820bc93e5e29cb371c9dedb256605c4c96360ef/datapack/lib/clan%20system.lua) explicitly lists the same nine clan names and normal/rank5 clothes, but uses181612..181629 and separate clan/rank writers (lines263-273,310-339). It corroborates the clan origin of the titles. It does not establish the BBTK unlock requirements, mappings or tasks. Its bonuses/quests are not imported.

The [public Venom script](https://github.com/amoxicilinaaa/server/blob/a820bc93e5e29cb371c9dedb256605c4c96360ef/data/actions/scripts/quest/venom.lua) is UID3551 and grants stones/coins/box plus8000XP. Local BBTK is UID55003, level>30,30x2160,20000XP, one-time storage and a home return. Same file name does not establish the same map/reward. Searches for the exact local description, storage call, unusual outfit spelling and helper combination did not locate a matching indexed source; search coverage is not exhaustive.

## Chest/map follow-up

Reparsed all282892 OTBM item nodes with strict attributes, including nested nodes. Exact map SHA256 remains dbb51b8fd94ee19023af3ab997d7fe6e369eef158f226c3c476d5cd1c8ccd25c. Actual UIDs are50004,50013,55000,55001,55002,60003,60004. Neither UID nor AID1000,55003 or the public3551 exists. Item SID3551 in item definitions is a door, not proof of a quest UID.

Only one OTBM was found under the supplied source folder; no second map/backup was found there. The original `forgottenserver.rar` was listed without extraction: it contains a database, not engine source or an alternative map. No database/config/account data was opened or executed. Registered startup source creates/labels Oak balls and runs startup bookkeeping; no missing chest binding was found in the inspected startup/mod paths. Arbitrary external engine/server-persisted map state remains outside this proof.

The existing6 empty unbound chests and1 empty wooden box have no source reward/UID linking them to Venom. Their placement must not be guessed from nearby Poison Pokemon or an administrator's poison-area teleport. UID1000's named Elite Hitmonlee item still lacks pkname/level/boost initialization and an actual placement; its description alone is not a full Pokemon reward.

## Result and validation

Evidence is in `generated/clan-chest-research-036.json`: local source hashes, strict map UID/AID inventory and pinned public comparisons. No original file, runtime, save schema, outfit entitlement, chest placement, reward or balance is changed. `node tools/audit-wardrobe-unlocks.cjs` passes classification and existing raw-source checks. Full local npm test PASS; exact-head PR CI runs after push and includes the full browser suite. Runtime/browser inputs are unchanged. No merge, version/tag or deployment.
