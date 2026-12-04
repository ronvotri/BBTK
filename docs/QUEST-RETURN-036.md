# Quest chest town return — candidate 0.1.36 (not released)

Baseline main 0.1.35 `2ab650959c1e6edeb63ba98b60c2fede20f3d839`, CI #77 (46785023794): npm test, browser, Wrangler all successful. This candidate remains version 0.1.35 until a verified release; do not interpret a branch as deployment.

## Source evidence and implementation
The original-library manifest and compressed/decoded source bundle SHA-256 matched; all 130 raw file hashes matched. Read original `data/actions/scripts/quest/pewter.lua`, `desert.lua`, `venom.lua` and `ice.lua`. The three reward chests set storage 55000/55001/55003, award original amounts and teleport summoned Pokémon and trainer to the town temple. The old adapter omitted the return. The original Ice chest sets 55002 to unlock skiing; no extra wardrobe entitlement is invented.

The offline adapter uses the last registered `story.home` (original start when absent) and the existing collision-checked relocate routine. No reward is issued if the destination is invalid or the complete item award cannot fit. An in-flight guard rejects concurrent claims, special travel and battle states; no additional save fields. Source level thresholds and item/XP amounts are unchanged. Successful travel clears combat/auto and stale skiing. The original teleport magic ID 21 remains quarantined by the capture-only guard; no replacement art is invented. Other chest branches remain synchronous and unchanged.

## QA gates
Added logic checks referencing the actual archived Lua, and a headless browser check locating real map unique IDs and using the actual action dispatcher. Check both full suites on this branch; verify actual CI, old JSON compatibility, production deploy and live behavior before release. The new save test serializes schema1 and reloads; it is not a separately imported historical player save. Current environment cannot clone directly or download the two release attachments; baseline evidence was read via GitHub, new tests not run locally. Do not mark the candidate PASS until its CI completes.

## Remaining
24 quest-gated wardrobe pairs: need individual source storage-writer and obtainable route verification. NPC branch coverage, missing registrations, shader behavior and physical device verification remain open. Do not reopen completed skill mapping work.

## CI #78 follow-up (2026-12-02)

[CI #78](https://github.com/ronvotri/BBTK/actions/runs/46787450730) completed: npm test PASS, browser FAIL `No reachable source chest 55003`; deploy skipped. The packed map contains Pewter (1001,1048,8), Desert (1063,523,11) and Ice (1024,1092,11), but no item with UID or AID 55003. The Lua registration exists. The test previously assumed the missing UID was placed. Preserve Venom's logic test, record an explicit BLOCKED_MISSING_MAP_UID row in browser evidence, and run strict real dispatcher checks for present chests; if a real Venom UID is recovered, exercise it instead. This is a coverage correction, not certification of Venom playability. No fabricated chest placement, no changes to game data. Original `data/world/poke.otbm` is needed to distinguish missing source placement from an exporter omission. Do not release this candidate as complete before the source gap is resolved (or the owner explicitly accepts the narrower scope), new CI passes and old-save/live checks are done.

See WARDROBE-UNLOCK-AUDIT-036.md for the 24 missing unlock routes and the separately verified source Shiko reward. No gameplay entitlement changes in this follow-up.

## Local original-map follow-up

See LOCAL-SOURCE-036.md and assets/local-source-036/evidence.json: every original OTBM item node, including containers, was scanned. UID55000/55001/55002 match export; UID/AID55003 is absent in the original map revision as well. Keep Venom blocked and do not invent placement.
