# Owned Pokémon preview and map places — unreleased0.1.36

## Owner design

Owned-info keeps the hero-card previous/next arrows, title companion/evolution actions, personal information and scrollable stats. The portrait loops actual Walk frames using a UI animation clock while gameplay stays paused. No synthetic frames, CSS bobbing or changes to world.clock, combat cooldowns, saved members or active companion. Fainted members remain static. Closing/hiding the window stops the preview and releases its bounded48-frame thumbnail cache. Existing native multi-frame forms use original frames; PMD-backed Pokémon use their real Walk sheet and frame durations. A source-static appearance stays static.

Active and passive rows now include their existing source icon, skill name and level/cooldown/unlock details. All236 unique selected icon resources across151 Kanto entries decode in browser. The custom offline Ditto Transform has no corresponding original move icon; it uses the real species portrait fallback rather than invented skill art. Six active/four passive selection and gameplay rules are unchanged. Locked text remains legible; only its icon fades.

## Map names and small service icons

Owner rejected the first boxed-label preview because it covered terrain. Final labels are plain translucent town text (70% alpha), with a fine light text halo and no panel/background. Mark shops use a small bag outline; actual healing locations (including Delia and Nurse Joy) use a medical cross. Icons also use70% alpha. No Oak/home/service name panels are drawn. Existing terrain opacity remains60%, controls, zoom, per-floor fog, exploration persistence and pathfinding stay unchanged. Labels/icons respect discovery and source floor, avoid controls and each other, cap at24 visible markers and do not reveal or mutate exploration.

Nine actual OTBM town nodes were read without modifying the original map. Separate asset branch feature/source-map-labels-036, initial commit69079471488fe5aedab2819edf2591943c86ad06 and teleport follow-up7e416e144befee9bb18822b8b457425955e3f275; gameplay cherry-picks708a082/11492b9. assets/map-places-036/manifest.json records raw node bytes, source SHA256, UTF8/LF payload hash and positions. Runtime includes only1931 bytes of town/boat/region data, not source archives. NPC service icons use actual loaded NPC positions/scripts.

| Source name | Display name | Actual temple anchor |
| --- | --- | --- |
| First Town | Thị trấn khởi đầu |1006,1014,7|
| Thap Xinh Dep | Tháp Xinh Đẹp |1008,944,4|
| City 1 | Thành phố 1 |1081,925,3|
| City 2 | Thành phố 2 |1191,811,7|
| City 3 | Thành phố 3 |978,800,7|
| Thi tran linh hon | Thị trấn Linh Hồn |1135,718,7|
| City 4 | Thành phố 4 |1211,656,5|
| Mt.Moon | Núi Mặt Trăng |1332,876,7|
| Thanh pho do nat | Thành phố Đổ Nát |1351,745,7|

Registered !tp takes eight allowed source town names directly through getTownTemplePosition(getTownId(param)); /town also resolves the original town table. They confirm the exact OTBM names/temple anchors. Five literal boat routes in npc/scripts/roa.lua provide alternate verified landing anchors for City1–4/Soul Town; City4 therefore labels its explored ground-floor landing even though the temple is on floor5. Towns show once per floor, using the nearest discovered verified anchor. Eleven literal /gto destinations from talkactions/scripts/add.lua add descriptive area labels (bike, valley, saffari, flying, electric, poison, ice, fossil, water, grass, rock) at their exact source coordinates/floors. Registry bindings and script checksums are in the manifest. No cheat/teleport command is added to the Web game.

These are point anchors, not measured city boundaries. Source heal.lua independently agrees on town IDs/coordinates but calls town2 Hidden Town, whereas actual OTBM names it Thap Xinh Dep; actual map takes precedence. Lexical searches of source data Lua/XML/text and client modules found no Cerulean/Pallet mapping, and only a Pewter quest/NPC reference without a complete city table. Do not relabel generic towns with guessed canonical Kanto names. A confirmed city mapping can replace display aliases later without changing positions or saves.

## Verification

New tests/map-places.cjs verifies all9 IDs, payload checksum/LF and each raw town node against display positions/source names, eight !tp resolutions, five boat landings and11 /gto region destinations. tests/info-map-browser.cjs exercises real changing portrait pixels while world clock/save/active member remain unchanged; previous/next browsing, cleanup, active/passive icons, all236 unique icon decodes, hidden/floor label rejection, no exploration mutation, compact service icons/no service text, boat-floor fallback/dedup and explored region discovery, non-overlap/bounds and390x844 portrait plus844x390 landscape screenshots. Headless emulation is not a physical-phone test. Integrated test and CI results are recorded in the current handoff; package remains0.1.35 and this candidate is not released.

All original chest follow-up work remains included. CI103 on c0e54be9fe7b860624b6b6d37e48663d3afce694 passed after the canonical-LF correction; CI102 failure remains documented. Open source gaps remain Venom55003/UID1000 missing placement,24 unverified quest outfit routes, absent engine C++ lighting/time sources and unverified personal resistance combat consumer; do not claim100% original parity.

Full npm test and npm run test:browser passed locally on this final code, plus controlled0.1.30 JSON/save/SW upgrade/reload. The animation assertion waits for an observed pixel change and snapshots state at that frame: a fixed220ms sample could land on the same frame after a full cycle under load. No assertion was removed or gameplay timing relaxed. See PR15 for exact-head CI; main/deploy remain unauthorized.
