# Wardrobe unlock audit — 0.1.36 candidate (source gap)

Latest owner follow-up: [Venom and full-GYM outfit](OWNER-QUEST-RESTORATION-036.md). Existing chest1273,964,9 is now owner-confirmed Venom through a web-only binding; original OTBM still lacks UID55003. Outfit132 has the owner's all-current-Gym-badges rule; original writer remains unverified. Earlier blocked statements below describe source/history, not the new runtime status.

Compared the original `data/XML/outfits.xml`, original NPC clothing tables and packed map/action registrations at commit `a369e78f59a44defe8aaf98f3dc796d0f6a3ff75`. XML defines 44 pairs: 2 unrestricted, 18 sold, 24 gated without a source shop entry. The gate is the XML **quest** storage, not the XML outfit ID. The available original-library contains 130 files (113 Lua); the separate spell archive contains 283 Lua scripts; also inspected the decoded scripts in the content pack that are absent from the raw archives. This is lexical evidence over the available sources, not proof about unarchived server code or arbitrary dynamic Lua execution.

| XML outfit ID | Storage | Female look | Male look | Name | Award route |
|---:|---:|---:|---:|---|---|
| 13 | 110 | 254 | 253 | Đội Hỏa Tiễn | Unverified |
| 14 | 111 | 848 | 847 | Seavell | Unverified |
| 15 | 112 | 850 | 849 | Sealvell King / Queen | Unverified |
| 16 | 113 | 852 | 851 | Naturia | Unverified |
| 17 | 114 | 854 | 853 | Naturia Keeper | Unverified |
| 18 | 115 | 856 | 855 | Orebound | Unverified |
| 19 | 116 | 858 | 857 | Orebound Hero | Unverified |
| 20 | 117 | 860 | 859 | Raibolt | Unverified |
| 21 | 118 | 862 | 861 | Raibolt Legend | Unverified |
| 22 | 119 | 864 | 863 | Psycraft | Unverified |
| 23 | 120 | 866 | 865 | Psycraft Enigma | Unverified |
| 24 | 121 | 868 | 867 | Wingeon | Unverified |
| 25 | 122 | 870 | 869 | Wingeon Dragon | Unverified |
| 26 | 123 | 872 | 871 | Malefic | Unverified |
| 27 | 124 | 874 | 873 | Malefic Lord / Lady | Unverified |
| 28 | 125 | 876 | 875 | Gardestrike | Unverified |
| 29 | 126 | 877 | 878 | Gardestrike Champion | Unverified |
| 30 | 127 | 880 | 879 | Volcanic | Unverified |
| 31 | 128 | 882 | 881 | Volcanic Master | Unverified |
| 32 | 129 | 791 | 790 | Nhà Thu Phục Pokémon | Unverified |
| 33 | 130 | 845 | 846 | Phù Thủy / Dracula | Unverified |
| 34 | 131 | 843 | 844 | Miêu Nữ / Đầu Lâu | Unverified |
| 35 | 132 | 1015 | 1014 | Bậc Thầy Pokémon | Unverified |
| 40 | 137 | 965 | 964 | Cô Dâu / Chú Rể | Unverified |

No direct numeric storage setter for these 24 gates found in the inspected Lua using the known setter names. Dynamic storage writes exist. `data/npc/scripts/clothes.lua:51` writes the selected table entry ID (100–109, 1500 currency each in the shop's source units). `data/npc/scripts/clothes vip.lua:49` writes IDs 133–136 and 138–141 (10 diamonds, item 2145). Neither table sells any of the 24 pairs. `data/lib/050-function.lua:114–121` is a generic addon helper; it is not evidence of a normal player unlock. The packed `talkactions/scripts/storage.lua` can set arbitrary values; do not treat that as a legitimate quest. Source aliases/helpers and unarchived sources still require review.

## Confirmed separate quest reward

`data/npc/scripts/shiko.lua:85–90`: completing stage 7 awards 100,000 EXP, sets storage 102 (Rapper) to 1, rank storage 60001 to 19 and stage storage 50010 to 8. This is an alternate route to a **sold** outfit, not one of the 24. The existing Shiko quest adapter already executes the branch. Extend browser coverage to assert the storage and wardrobe ownership at completion; do not add a second award.

## Reproducibility and boundaries

`npm test` runs `tools/audit-wardrobe-unlocks.cjs`: validates archive hashes, original XML and both source shop tables, matches runtime wardrobe metadata, inventories lexical candidates (including dynamic storage expressions), emits `test-results/wardrobe-unlock-audit.json`. Runtime regression verifies all 24 cannot be purchased or worn without source entitlement. Source gaps must remain locked; no fabricated unlock, free grant, shop entry, new NPC or map coordinate. No save schema change.

Local follow-up: compare the actual `D:/3rd bbtk lvl/data/world/poke.otbm` read-only with the exporter; inspect omitted source scripts, original quest registrations, NPC XML and any legitimate dynamic outfit grants. Do not publish private configuration or player/account data. CI #78 failed because map UID 55003 is absent; see QUEST-RETURN-036.md. The next CI is pending and this audit does not certify 24 obtainable outfits or production deploy.

## Local source follow-up

Local data/mods scan covers1146 Lua/XML files with setter candidates preserved; no direct numeric setter for the24 quest gates found. Alias/dynamic/engine uncertainty remains, so no new entitlement is granted. See LOCAL-SOURCE-036.md for exact evidence and limitations.

## Clan classification follow-up, 2026-12-03

18 of the24 locked pairs have nine clan-family names (base and advanced); the other6 are separate costumes. This does not certify a playable BBTK clan task chain or a Bill entitlement. See [source and public comparison](CLAN-CHEST-RESEARCH-036.md). The portable audit now emits this classification and distinguishes Bill's17 elemental vocations. Ownership gates are unchanged.
