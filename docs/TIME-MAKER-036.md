# Time Maker / Đấu trường thời gian — 0.1.36 candidate

Source: archived `data/npc/scripts/time maker.lua`, raw SHA256 `1cb8bcc7746671374566b450fbf72e624232cc786da9ba9f4dd0e0b7d0b60d2a`. Source lines 4–13, 34–40, 48–72, 76–108 and 110–195 define the milestones, exchange and title controls. Original Lua remains archived verbatim. The existing offline arena in src/encounters.js has ten waves, one coliseumLevel per cleared wave (cap 250), points equal to round * 100 per wave; this is an existing local adapter, not proof of original per-monster point/drop parity.

| Level | Item ID | Count |
| --- | --- | --- |
| 20 | 2157 | 2 |
| 50 | 2157 | 5 |
| 70 | 12645 | 50 |
| 100 | 2145 | 30 |
| 135 | 2361 | 2 |
| 170 | 6569 | 5 |
| 210 | 13106 | 1 |
| 250 | 12646 | 1 |

50014 tracks claimed stages, 60010 points, 60011 visible title. The source show branch always selects reward[1] and excludes stage 8. Correct the local Lua adapter to restore the earned stage's original title for 1–8. Hide still clears the visible title only. Preserve exact reward quantities and 5000 points/diamond. Expose earned title, level and points in the existing character summary. No new save fields or version bump. Master Ball is a single-player inventory stack: source per-item owner metadata is not a verified online trading restriction.

Browser regression uses actual packed Lua: all eight below-threshold gates/claims, distinct titles, hide/show including stage 8, save1 reload, no repeat final reward, exact/insufficient exchange, negative quantity rollback, character summary show/hide. If no Time Maker NPC is present, the report explicitly marks missing map placement and uses a test-only fixture; no fabricated map placement. This is not a full natural 250-level playthrough, physical phone test or pixel-perfect original overhead title renderer.

Previous commit 010e95e CI #79 (46796444760) completed successfully; Venom remains blocked by missing map UID, 24 outfit unlock routes remain unverified. This new candidate must pass its own CI; no release, merge or deployment. Local full build unavailable in Cloud due to network/DNS and absent checkout. Next inspect actual NPC placement and title UI/mobile; continue other source-confirmed NPC branches (Ronny's source has local msg_buy state reset and missing sex-change charge; do not add an online cash shop).
