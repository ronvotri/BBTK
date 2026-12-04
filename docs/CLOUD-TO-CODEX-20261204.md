# BBTK 0.1.36 — Cloud → Codex handoff, 2026-12-04 22:35 ICT

## Repository and preservation rules

Repository: https://github.com/ronvotri/BBTK
Development PR: https://github.com/ronvotri/BBTK/pull/15 (open, draft)
Verified remote development head: 74e83d028fe1ad5ac086f1f500802b3341bd3ccb, feature/quest-chest-town-return-036.
Verified PR base: 2ab650959c1e6edeb63ba98b60c2fede20f3d839 (v0.1.35).
Local unpushed work cannot be seen from Cloud. Inspect git status, local branches, worktrees and diffs, and preserve local changes before integration. Fetch first; do not reset, clean, force push or overwrite a user's working tree. Integrate on a new review branch based on the actual latest local development head, not blindly on this historical checkpoint. Keep PR draft and main unchanged unless owner authorizes release. No tag/version/deployment performed by this handoff.

Read AGENTS.md, docs/HANDOFF.md, docs/CODEX-NEXT.md, docs/SOURCE-SIZE-KEYS-036.md, docs/QUEST-SOURCE-RECHECK-036.md, docs/QUESTS.md, and the new Cloud documents on their respective branches. The older HANDOFF/CODEX-NEXT entries describe the earlier runtime, not the Cloud branch state.

## Verified branch matrix

| Branch / exact head | CI | Decision |
|---|---|---|
| cloud/wild-ai-036 / 5e2a919a3eeb54ed8b9f9a086604aef410a75c06 | [47308590582](https://github.com/ronvotri/BBTK/actions/runs/47308590582) full PASS | Preferred combat integration, includes target batches 1–3 and natural wildlife fixes |
| cloud/target-usability-036 / 0a7744c8ad6d1d31755f3f7f150a8deb1e3e776d | [47303824744](https://github.com/ronvotri/BBTK/actions/runs/47303824744) full PASS | Already ancestor of wild-ai; do not apply again |
| cloud/target-usability-036 / d1b150d77ae5a2ad3d9b4e9a995ff2cfb99a7e55 | [47306935175](https://github.com/ronvotri/BBTK/actions/runs/47306935175) FAIL | Isolate and diagnose joystick batch 4; do not merge branch tip wholesale |
| cloud/quests-parallel-036 / 2cd1d1322e6370509c70cbd186431e5c4238c66c | [47297772210](https://github.com/ronvotri/BBTK/actions/runs/47297772210) FAIL | Quest, Dex, bag features passed focused tests, but full suite did not run to completion. Diagnose before integration/publication. |

All three Cloud branches originate from 74e83d0. Wild AI has four commits ahead (three stable target commits plus wildlife). Quest branch has six commits ahead. Target branch tip has four commits ahead, including the failing joystick delta. Prefer merging/reviewing the verified wild-ai commit once, not separately reapplying its ancestors. Inspect shared file conflicts manually and retain latest owner decisions. This documentation-only handoff branch is not an additional runtime to merge.

## Priority 1: combat experience

Owner testers reported difficulty tapping monsters, lost targets, and sluggish/unnatural wild AI. Already implemented and tested: singleton target button, stable target cycle, manual target retention (12 tiles existing leash), manual acquisition8/auto acquisition5/auto retention7 as Cloud UX choices; sprite-position touch hitboxes, two-finger selection, drag rejection, same-target order preservation, actual skill-range pursuit, queued skill feedback and source geometry guards. See docs/CLOUD-TARGET-USABILITY-036.md.

Wild AI batch1: choose legal unlocked damage move rather than wasting6s on an illegal choice; retry unavailable cast at350ms while retaining normal successful6s cadence; clear stale natural aggro at existing leash/floor/safe bounds; legal home return to roaming radius3; reset attack/heal timers on actual respawn. No new damage, loot, global speed, species, or flee threshold. Scripted gym/arena/campaign behavior mostly unchanged. CI full PASS included npm test, 150/150 level30 ordinary balance victories, focused target/combat/wildlife tests and full browser suite. Real source-map Lick example: Gastly took2 legal steps, range1, 17000ms cooldown, kept same target. Headless fixtures are not real-phone verification.

Joystick batch4 remains failing: tests/joystick-response-browser.cjs:46 'Skill tap must not release joystick'. npm test and focused target/combat tests passed; later browser tests skipped. Reproduce with real CDP pointer trail, inspect pointerId ownership/capture, ghost-click filtering, resize/modal/focus resets and whether the failure is cast count or joystick state. Do not remove the assertion or treat as test-only without evidence. Keep existing375ms cardinal speed and diagonal sqrt(2), source collision, size/Speed and eight-direction hysteresis. Preserve secondary finger skill/target while primary joystick held; no auto-cast or movement buffering across busy intervals, floor/world/modal changes.

## Priority 2: source-backed monster AI (new evidence)

Read docs/CLOUD-WILD-AI-036.md and run python3 tools/audit-wild-ai-source.py. CI audit actually matched378/378 registered monster definitions to archived XML, zero missing, invalid or flag drift. Archive564 XML; 148 registered rows contain attack entries, 378 have target rules. 1385 attack entries; 150 interval attributes; 1236 chance attributes; 257 distinct attack names. 43 peace-list names. This is inventory, NOT complete runtime parity. Many registry rows lack attacks; investigate their original variant/level mapping rather than fabricate inheritance.

Examples verified from original XML:
- Rattata: targetdistance1, atk interval2330, named moves with chance50.
- Pidgey: targetdistance1, atk2680, Sand Attack chance40, other listed moves chance50.
- Gastly: targetdistance3, range interval2160; Hide35, Mean Look40, other listed attacks50.
- Abra: targetdistance3, range1940, Recover40, Calm Mind50.
- Onix: targetdistance1, atk2380.
- Charizard: targetdistance1, atk1720; Rage interval2000/chance50.
- Snorlax: targetdistance1, atk3260; defense Snore70, Rest40.
These are raw source attributes, not a verified interpretation of the missing server scheduler.

Source mspawn.lua: peace list includes Pidgey and Abra; XML hostile=1 is not enough to classify actual behavior. Registers WildDir/WildCast/WildAttack/WildTarget for peace species, WildAttack2 for others; onAttack redirects player target to first summon when present. On local D:/3rd bbtk lvl inspect actual event registration XML, these Lua handlers, data/spells/spells.xml and referenced scripts, plus server config/native C++ if available. Confirm semantics of interval, chance, atk, range, hp, staticattack, runonhealth, level/variant rules before porting. Preserve missing source evidence; do not use another TFS version's defaults as proof. Current runtime uses curated companion profile, not full original monster spell list. Implement wild-specific profiles separately so six active/four passive owned Pokémon stays unchanged. Prioritize targetdistance/ranged positioning, basic attack cadence, original named spells/control/support, event behavior and retreat only where evidence supports. Keep offline balance; compare before/after actual runtime trials. Do not simply increase damage to make AI look smarter. Audit CPU/pathfinding/effect costs in crowded fights; measure frame timing on physical phone if possible and use separate QA fixtures otherwise.

## Priority 3: quest/Dex/bag integration

Read docs/CLOUD-QUEST-LEDGER-036.md, docs/DEX-PORTRAIT-FIX-036.md, docs/CLOUD-BAG-TIERS-036.md, docs/CLOUD-BAG-STOCK-036.md, docs/CLOUD-BAG-CAPACITY-036.md on quest branch.

Quest audit 1146 source inventory, 415 local recheck references, seven campaign mappings, five placed/two unplaced; preserve exact source vs owner adapters. UID1000 not recovered; Venom owner-approved coordinates1273,964,9. 24 outfit source writers not established, one132 owner adapter, 23 still unverified. No invented missing NPC rewards. Dex portrait fixes verified at320/390/430px, vertical scroll and rotation. Existing quest/NPC audit and focused checks passed.

Bag tiers: Pokébag10, Great20, Super30, Ultra40, Scyther60, Dragonite80, Mew100. New player wears starter, no duplicate inventory copy; old/imported saves protected. Mark and Rikando stock per character once per purchased type; source5 diamond prices unchanged. All27 source designs retained; 20 other designs remain legacy64 pending owner decision. Count distinct visible item types, stack quantities remain independent. Full bag blocks reviewed voluntary new-stack purchases and depot withdrawal; existing stack and genuine upgrades allowed. Earned loot/mandatory rewards kept as visible overflow (Cloud safety decision, not universal hard cap). Keep owned/locked ball metadata, rollback diamonds/currency and reward state, no silent deletion. No new diamond economy or retirements approved. Mew bag Time Maker stage7/level210.
CI5 actual: source audit, npm test, bag logic, quest/NPC, Dex portrait and bag-tier browser PASS, including bound ball conservation/reload. Fails tests/trainer-capture-services-browser.cjs:3:1512, '0 == 20' on #bagGrid child count after Great Bag upgrade; prior bagInfo and equipped/consumed assertions succeeded. Diagnose render timing/category/grid signature and actual visual state rather than weaken assertion. Full suite skipped. Repair and re-run before merging/deploying. Remaining optional acquisition paths/stack-limit overflow and policy need review.

## Acceptance and handoff back

- Preserve offline save schema1, original DAT/SPR pixel geometry, individual90–110%, speed2-size, native collision, 3x Fly/no shadow flight or KO, actual XY map/fog, remappable F1–6 skill/F7 Other/1–6 item/F8–10 context, private GM flag only, manual KO-first capture, Shiny protection. No private save/DB/credential upload.
- Check each patch against latest AGENTS.md. Run npm test, specific Node + browser tests, npm run test:browser. After integrated build, run all newly introduced focused suites explicitly (target usability, combat response, wild-ai, joystick response after fix, quest evidence, dex portrait, bag tiers and trainer capture). Record exact commit, CI, full/focused counts, artifacts, failures, source evidence, synthetic vs actual route, no physical test claim unless done. Do not use successful CI for one branch as certification of integrated branches.
- Real phone portrait/landscape: natural walking, rapid turns, hold joystick + target + skills, moving/occluded target lock, kill/capture/reselect, passive/hostile/ranged species, dense battle FPS, menus/rotation/resume, bag/shop/depot. Build isolated preview first; shared https://bbtk-web.pages.dev/ only after explicit owner authorization; no version bump/main merge/tag without authorization.
- 3DS port deferred until core game finished; no implementation now.
- After integrating, update docs/HANDOFF.md and docs/CODEX-NEXT.md on reviewed development branch and push checkpoint. Report unresolved tasks honestly. No work claimed from Codex's unpushed local session.

## Prompt to paste into Codex

Tiếp quản BBTK từ Cloud, đọc toàn bộ tài liệu này trước. Tôi đang có thể có thay đổi local chưa push: bảo toàn chúng, fetch và xác định HEAD thật trước khi tích hợp. Dùng nhánh tích hợp riêng; ưu tiên phần combat ổn định từ cloud/wild-ai-036 tại 5e2a919a3eeb54ed8b9f9a086604aef410a75c06 (đã bao gồm target batches 1–3). Không lấy luôn target branch tip d1b150d vì CI joystick fail. Đọc XML/Lua AI gốc ở D:/3rd bbtk lvl và tiếp tục phục dựng theo evidence, ưu tiên trải nghiệm người chơi, ranged AI và skill scheduling. Sửa joystick failure và kiểm định nhánh quest/bag riêng trước khi gộp. Đừng làm lại phần đã PASS hoặc bỏ test để cho xanh. Kiểm thử đầy đủ trên HEAD tích hợp, lưu GitHub và tài liệu bàn giao. Không merge main, deploy web, tag/tăng version hoặc đụng save riêng khi chưa được tôi đồng ý. Làm thực tế theo nhóm lớn, báo cáo commit/CI/kết quả thật và lỗi còn lại.
