# Owner-authorized online test and recovery follow-up —2026-12-03

The owner requested uploading the candidate for online testing, then explicitly corrected the destination to the existing https://bbtk-web.pages.dev/ URL. This authorizes production Pages uploads of the tested candidate in this work. Git main is not merged, package/app release label remains0.1.35, and PR15 remains draft. Subsequent source-backed fixes in this same test scope may be uploaded after validation; no new merge/tag/version release authorization is inferred.

## Initial deployment and real-host regression

CI111 passed be736b9. Its exact24-file tested dist was uploaded through existing Wrangler OAuth to bbtk-web/branchmain, deployment6224d4de (https://6224d4de.bbtk-web.pages.dev). All23 public files on the original URL matched the tested SHA256 values; _headers is deployment configuration, not a public file. No credentials were copied into the repo or the Web bundle. Main Git remained2ab650959c1e6edeb63ba98b60c2fede20f3d839.

Real-host browser checks reached successful boot, actual walking preview, original skill/Other metadata, save/reload and portrait/landscape UI. Turning the network off exposed a real offline-reload defect: Cloudflare Pages returns308/index.html→/. The old worker's cached index.html response was redirected, which cannot be returned to a navigation request using manual redirect mode. The local HTTP fixture had not reproduced that canonical redirect.

tests/offline-browser.cjs now models the same308 redirect. It reproduced net::ERR_FAILED with the previous worker and passes after the fix without relaxing its cache/save/skill/animation assertions. The worker now falls back to the cached canonical root and normalizes any legacy redirected HTML response. Cache lookups stay within its own complete build; unrelated caches are not used/deleted. The worker source contributes to cache identity. Updates still require the existing explicit Save and update action or normal closed-tab activation: no forced mid-game reload or automatic skipWaiting/clients.claim.

Settings update status now reads the real package version through compact app metadata instead of displaying the obsolete hardcoded0.1.31. This is a display correction, not a release bump. The loading artwork, save1 key, game asset resolution and offline design remain unchanged.

## Source healer repair and Lua numeric bridge

Further source comparison supplies evidence for a bounded City2 repair. The original heal.lua row key1191/811/7 is exactly the OTBM Town4 temple, but its machine position is1190,807,7. The unique matching source Nurse Joy using heal.lua actually spawns immediately east of that machine at1191,807,7. The original NPC XML and spawn.xml, original table/machine coordinates and OTBM temple are checksum recorded in assets/source-movements-036/heal-repair-manifest.json. tools/export-heal-repair.py reads those sources only and rejects drift.

The offline adapter aliases only that exact Nurse/name/script/position to the original existing Town4 table row. It preserves the original machine position and temple, never moves the NPC, adds no machine sprite, does not infer nearest towns, and leaves the unmapped Coliseum healer without a new town. The original archived Lua remains unchanged; only the local execution copy receives the verified alias. Clean UI and original Lua healing now agree.

Testing the actual Lua session found a broader binding defect: the bridge always used lua_pushnumber. In this vendored Fengari5.3 build, integer-valued coordinates then concatenate as1191.0/807.0/7.0, which misses every integer source position-string key. The bridge now pushes integral values within the verified signed-int32 range as integers. Fractional HP and larger values stay floating point, avoiding truncation/wrap. The source table therefore resolves correctly for all nine town healers, not just the City2 repair. This also preserves source integer-key semantics in other NPC functions; full NPC transaction/gift/story regressions remain mandatory.

New tests run all nine original healer Lua sessions and54 checks including actual UI healing, correct source machine lookup, exact town/temple save1 persistence, remote/identity/floor rejection, fractional73.5HP, large3,000,000,000-value preservation, unmodified source/NPC placement, no fabricated machine, and actual reward-chest return to City2. Unit tests also verify the original spawn/map hashes and exact repair boundary.

## Validation and remaining scope

Run npm test, npm run test:browser and the new service-worker/healer checks. Controlled0.1.30→current optional service-worker update, imported old JSON and subsequent reload retain money, party, PC, gender, bag capacity and quick slots. No new scheduler, combat budget, movement rate, shader or cache capacity is introduced. The prior30-minute report belongs to the earlier movement runtime and is retained as historical evidence, not recertified as this follow-up's runtime.

Final CI and live deployment identifiers/results are maintained in PR15 and the latest HANDOFF/CODEX-NEXT section. Source limits such as missing chest placements,24 unverified outfit unlocks, absent engine/audio data and intrinsically static frames remain explicit. The City2 issue is now repaired with evidence; it is no longer listed as an unresolved runtime gap.

## Published test verification

Verified runtime ca0c802d20c4f4628136147e184b4802cf7d9f4c passed full local npm test/browser, controlled old-save optional upgrade, and exact-head CI112/113 (46953636044/46953686534). Production8986fb96 now serves https://bbtk-web.pages.dev/; all23 public files match the tested dist. Actual-host headless mobile checks passed boot, animated owned portrait,8 HM destinations, save1 reload, portrait bounds and offline reload, with zero page errors. See docs/generated/online-recovery-validation-036.json for fingerprints and evidence. This updates the owner-authorized existing URL only; Git main remains unchanged and package stays0.1.35. No merge, tag or release bump. Full source parity and physical-phone certification remain unclaimed.
