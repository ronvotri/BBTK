## Map Studio cục bộ 2026-12-16

Chạy lại Build Test trên chính bản lưu muốn sử dụng. Kiểm tra tên thị trấn 9, nhà 443 và các chiếu nghỉ Y991 Z6 trước khi cập nhật. Không dùng kết quả thử của bản sao để phát hành map khác. Công cụ ảnh và tự sửa tại máy nằm ngoài kho mã này.

## VERIFIED LIVE world-authoring checkpoint — 2026-12-11

Existing production https://bbtk-web.pages.dev/ and fixed preview https://map-test.bbtk-web.pages.dev/ now serve tested map snapshot **228dedf9cbaa16d1e0889daf39393b3742c6b7b0**, world SHA256 **21ed0a95298f307153fd61f23a2cacf2a375b24a60e696ec5f61cf408f799c71**. Production canonical https://18fef536.bbtk-web.pages.dev , deployment8463381538. Source gameplay code **b0bb343333ed5b5d3cbd6ed359cd77ac3f37c5d7** on feature/studio-terrain-uid-20261211; draft PR88 https://github.com/ronvotri/BBTK/pull/88 targets the previous Build28/map integration. Later checkpoint commits change documentation only. Main remains2ab650959c1e6edeb63ba98b60c2fede20f3d839; no merge/tag/version/native/feed/signing change.

**Exact release evidence:** full source PR CI48687356798 PASS logic/all94 browser commands; safety48687350326 PASS110 Python+logic on Windows/Ubuntu. Preview48690444176 PASS all94 browser commands,6 extra actual audio/touch/travel checks and clean production build. Production48722237409 PASS, reusing that exact tested artifact without rebuilding. Artifact16477222386,56,800,387 bytes, ZIP SHA256 **6e0715ccc7aa5de1b304c0e2feb871a30f8b74da24ba6f207806477009ca289c**. Actual preview/production/canonical each matched all27 served files from the SHA256-verified ZIP (81 total comparisons); prior production/canonical matched54 exact old file hashes before promotion. Actual isolated HTTPS gameplay/save checks PASS on both live aliases: correct map/policy, source Chansey65–75, Clefable60–70/100-second timer,86 native NPCs including8 Heather/6 Mark, no removed invalid Aerodactyl or disposable room, exact save1 member fields and zero page errors.

**Local/tooling ready:** final fresh E:/BBTK-Map-Studio/Builds/studio-world-current-04 PASS source export, independent geometry/pixel/binding/route verification, npm logic, all94 browser commands and production build; activated managed Local-Test-Game and verified the retained C:/ compatibility entry with headless gameplay/save/audio. Root config now uses **studio-world-v3** and **Editor/Versions/b16f002/DewralMapEditor-windows-x64** (native15 CTest PASS48623863160). Private profile/catalogue copied and verified; previous27ce9b8 and backups retained. Use E:/BBTK-Map-Studio/BBTK-Map-Studio.cmd:1 Editor →Save→2 Local or3 Online→wait PASS→explicit PHAT HANH. Save itself never publishes. Owner guide BAT-DAU-O-DAY.txt is updated. APK/PC/feed remain unchanged in this map-only batch.

**Scope:** source-backed ground/walls/objects/rooms, native manual/automatic stairs, explicit teleports, actual PC/depot placements, and implemented original quest UIDs follow the authored map. Quest guidance follows current UID positions; original reward conditions and one-time save storage remain. Virtual Venom and item depots now require matching source lineage; negative different-map regressions remain. Missing/unknown scripts, incomplete UID1000 rewards, changed nested loot, duplicate/destructively removed quest UIDs and fixed-coordinate quest-door relocation remain explicit errors. See MAP-STUDIO-WORLD-3.md; do not describe this as arbitrary Lua support or whole-game parity.

**QA nuances preserved:** the disposable63-tile room was never installed in Working-World or online. Independent source audit plus actual walking/Other stairs/wall collision/PC/depot/teleport/movedUID55000/save1 no-duplicate rewards PASS at3 viewports; its broad browser coverage was split first60/remaining34 around the isolated depot guard fix, not one immutable full94 run. Final real owner-map pipeline is a fresh single full94 PASS. Early failed candidates remain retained FAIL. Shared-browser live audio audits hit stalled HTTPS data downloads; independent fresh-browser cases retained every original assertion and passed desktop/touch/stuck-resume/high-rate/recovery/mute/actual nonzero master+music+SFX on both aliases. Local unmodified audio suite also PASS. This is headless emulation, not physical hardware/listening/GPU certification. Do not claim the large data.js files are byte-identical: decoded comparison shows only mapImport/mapImportProofs changed; all other data fields including species/art are identical. Proofs/logs are under Maintenance/ and Logs/.

Both protected original D:/ and retained old E:/ poke.otbm remain SHA256dbb51b8fd94ee19023af3ab997d7fe6e369eef158f226c3c476d5cd1c8ccd25c. Working map/source/baseline/backups/save schema1/key/origin are preserved. Future source work starts from this feature branch and current live map ancestry, not old Studio/Build18 snapshots. Native packaging is a separate owner-authorized task; preserve current map/audio/Shiny dependencies if doing it later.

Older entries below are historical and may describe pending/superseded candidates.

## ENABLED Local world-authoring checkpoint — 2026-12-11

World-authoring code b0bb343333ed5b5d3cbd6ed359cd77ac3f37c5d7 on `feature/studio-terrain-uid-20261211`, draft PR88 https://github.com/ronvotri/BBTK/pull/88. Full CI48687356798 PASS all94 browser commands and logic; safety48687350326 PASS110 Python tests and logic on Windows/Ubuntu. Final clean local Build Test `E:/BBTK-Map-Studio/Builds/studio-world-current-04` PASS source export/independent verification/npm logic/all94 browser/clean production build; activated managed Local-Test-Game. No failed room/current01-03 candidate was activated. Headless check of the actual retained C:/ compatibility game URL PASS map policy/world, all86 source NPCs (8 Heather/6 Mark), both source Chansey/Clefable variants/timers and exact save1 member reload; no page errors. Private user save never loaded.

Root studio-config now uses **studio-world-v3** and side-by-side **Editor/Versions/b16f002/DewralMapEditor-windows-x64**. The new native editor's15 tests PASS run48623863160; copied private profile/catalogue verified, old27ce9b8 kept. Editor/source original maps and save origin remain intact; no foreground/GPU or physical-device certification.

Real world SHA256 **21ed0a95298f307153fd61f23a2cacf2a375b24a60e696ec5f61cf408f799c71**.1,153,895 tiles,3,529 native images,3,094 monsters,86 NPCs,126 source variants,1,152 authored action bindings,46 manual source stairs,118 PC tiles and51 item depots. Static dry-foot route regression covers93 objectives; it is not full gate/Surf/Fly difficulty parity. Disposable63-tile room independently audited and played through actual stairs/walls/PC/depot/teleport/movedUID55000/save1 at3 viewports. Its browser coverage is explicitly split: first60 commands before isolated depot provenance fix and all34 remaining after it; final actual owner-map pipeline is a fresh full94 PASS.549 public code/test inputs matched the final room QA runtime. The room was NEVER placed in Working-World or production.

**Web pending:** tested snapshot228dedf9cbaa16d1e0889daf39393b3742c6b7b0 pushed through the actual Studio Publish command to map-preview/20261211-012820-fa32960b; preview/full-audio/travel run48690444176 is running. Existing production still43aa9dc.54 exact old served file checks matched its verified CI artifact on production+canonical602d6a4d before promotion. Do not say world3 is online until exact preview/production artifact and live proofs are recorded.

Owner: open E:/BBTK-Map-Studio/BBTK-Map-Studio.cmd →1 Editor, Save →2 Local or3 Online. Online waits for a matching PASS/CI and explicit PHAT HANH; Save alone never publishes. No manual code edits for supported original-source terrain/rooms/stairs/teleports/PC/depot/known UID placements. Missing/incomplete scripts, UID1000 rewards, nested-loot edits and fixed-coordinate quest-door relocation remain explicit errors; see MAP-STUDIO-WORLD-3.md. Both map and source fingerprints are required for depots/virtual Venom; negative regressions retained. Quest guidance follows current certified UID positions without rewriting archived source evidence.

Main2ab650959c1e6edeb63ba98b60c2fede20f3d839/version0.1.35 unchanged. No merge/tag/APK/PC/feed/signing/schema/origin changes. Native packages are not part of this Map Studio checkpoint.

Older entries below are historical.

## World-authoring candidate — 2026-12-11 (QA running; not activated/published)

Branch `feature/studio-terrain-uid-20261211`, based on07d227e and retaining approved Build28/live-map ancestry43aa9dc. See [MAP-STUDIO-WORLD-3.md](MAP-STUDIO-WORLD-3.md) for supported source-backed terrain, rooms, manual/automatic stairs, teleports, PC/depot and implemented UID actions. Original maps, Working-World, baseline, source evidence, save1/origin and main are preserved. Native APK/PC/feed are outside this batch.

Independent real-map audit:1,153,895 tiles (2 empty additions),3,529 exact source atlas images,3,094 monsters,86 NPCs,126 source variants,1,152 action bindings,93 dry-foot route objectives. Python110 tests PASS. Disposable full-source room exercise passed actual walk/Other stairs, wall collision, PC/depot, explicit teleport, moved original UID55000 reward, no duplicate after save1 reload and3 mobile viewports. Full real-map Build Test and full disposable-room browser regression are still running; do not treat focused passes as complete QA.

Regression discovered and fixed source-fingerprint bypass in virtual Venom recognition. Keep the negative different-map assertion. Also update quest guidance placements from certified current map UIDs, retaining frozen source asset evidence; browser container-count assertions now follow all actual map containers instead of six fixed historical locations. Failed candidates room01/02/current02 remain retained as FAIL, never activated. A second negative regression also caught depot accepting a changed baseline fingerprint; both baseline and current-map depot checks now have explicit regression coverage. Candidates current02/03 remain failed and inactive. Final clean real-map candidate is `E:/BBTK-Map-Studio/Builds/studio-world-current-04`; fixture regression runtime is separate `studio-world-debug-02`, not publishable/owner map.

DME candidate b16f002 (world-v3 policy selector) passed15 native CTest suites: run48623863160, artifact16444049309, ZIP SHA2564168f40bb52c94512f7cff8654bc9ca8867d34dc91c3595e68639bb135936c1d. Installed side by side under Editor/Versions/b16f002/DewralMapEditor-windows-x64 with exact copied private catalogue/profile, original27ce9b8 retained. Root config staysv2 until final full game QA PASS. Foreground/private-client GPU and physical device QA are unverified.

Next: complete all browser gates, commit/push checkpoint and full CI, activate verified real-map Local+world-v3 editor/config, then promote exact tested CI artifact to the existing Web only after production ancestry preflight. Do not publish disposable room, merge main, alter native feed/signing, or claim arbitrary new Lua/missing reward data is implemented. Unknown/incomplete quests, nested loot changes and coordinate-dependent quest-door relocation remain explicit errors.

Older entries below are historical.

## VERIFIED Web map checkpoint — 2026-12-11

Current branch: `integration/studio-build28-map-20261211`, PR86 https://github.com/ronvotri/BBTK/pull/86 (base approved Build28 release). The existing production URL https://bbtk-web.pages.dev/ and map-test preview now serve map commit **43aa9dc70389da4671714cc0792e857fa9c2d7bf**, world SHA256 **21512f4a703e80a5753c0d327343ebe14de2acf402bf137412735bbeb9eb3ec9**. Source gameplay base62d5fb8 includes approved Build28; do not return to old Build18 Studio previews or old17b17f86 world.

CI: full PR48610703517 PASS; Windows/Ubuntu95 Python + logic safety48610692131 PASS; Shiny review48610703556 PASS. Exact preview48610779171 PASS all93 browser commands plus6 actual audio/touch/travel checks and clean production build. Production48614869645 PASS, reusing the same tested artifact without rebuilding. Artifact16437970791 (56,751,932 bytes) ZIP SHA256 b6881e046896b5c4e49c99bc1e65b528336d97d595c5d8a5aa283cfb25436ff3. Live preview and production each matched all27 served file hashes from that exact ZIP. Prior Build28 predecessor was independently matched at27 files on canonical deployment and production alias before promotion; the new workflow also guards production ancestry.

Local candidate E:/BBTK-Map-Studio/Builds/build-test-92f2b962efea43bbabbe5c3ada589cee passed export/reconciliation/npm logic/all93 browser/build and activated managed Local-Test-Game. Independent extra copy passed8 audio/touch/travel/LAN commands. Actual final local/HTTPS browser proofs confirm Chansey65-75 at1043,728,7 and1085,660,7; Clefable respawn100 seconds at1355,872,2 and1364,844,2; all86 source NPCs (8 Heather/6 Mark), no converted/cloned services; exact existing save1 member fields survive reload. Authorized empty-tile Aerodactyl1428,666,1 is absent; original1437,679,8 remains. Zero page errors on preview/production. Production HTTPS WebAudio passed actual nonzero master/music/SFX output, trusted desktop/touch unlock, blocked-resume recovery, high-rate context and mute-preservation checks (headless, not physical listening). Proofs/screenshots/logs are under E:/BBTK-Map-Studio/Maintenance and Logs. Tests are isolated/headless, not owner-save or physical-device testing.

The source-audited full151 PMD pack is now frozen as four public tracked files with credits and cell/action/source hash report. CI validates it instead of regenerating PNGs with a different Pillow version. CI/local compressed JS filenames differ due Node gzip encoding, but independent decoding proved all151 sprite/action payloads and all other gameplay content identical; copied license/credit/vendor text differences are line endings. Online verification uses the SHA256-verified successful CI artifact. All17 approved music recordings and gains are byte-identical to Build28; only canonical JSON ordering changes their JS wrapper hash. No source art/quality/timing/capture balance was changed.

Git main remains2ab650959c1e6edeb63ba98b60c2fede20f3d839, version0.1.35; no main merge/tag/native package/feed/signing/save-origin change. Both original D:/ and old E:/ poke.otbm remain SHA256dbb51b8fd94ee19023af3ab997d7fe6e369eef158f226c3c476d5cd1c8ccd25c. Working map/source/backups retained. Use E:/BBTK-Map-Studio/BBTK-Map-Studio.cmd:1 Editor,2 update Local,3 update Online then explicit PHAT HANH. Mo-Game-Thu.cmd opens the current verified local game without rebuilding. Cloud's02-Cap-Nhat-Game-Local.cmd build/update semantics are preserved.

**Remaining (not claimed complete):** broader existing terrain/item/room/stair/UID/teleport/quest import still needs source-aware policies, collision/special binding and real route QA; unsupported changes remain blocked. Current policy supports source-backed actor add/remove/move, level/radius/respawn and simple existing-art bare-ground additions. Do not disable guards or call Portable2 fully complete. Future native packaging must retain this approved world and reuse exact verified public dependencies/artifact, never silently regenerate a different Shiny proof or revert to an older map. No APK/PC/feed publication in this map batch. Native Editor27ce9b8 remains separately certified15/15; private-client foreground/GPU and physical RG Cube tests are unverified.

Older entries below are historical and may show pending/superseded checkpoints.

## Map Studio continuation — 2026-12-11 (Build28 integration)

Active branch: `integration/studio-build28-map-20261211`, based on the approved Build28 release `62f5fcf5cec4efe698b68c6180706d7b1023c174`. Do not publish the superseded Build18 Studio preview. Run48603449836 was deliberately cancelled before deployment after detecting the newer live gameplay. Git main remains unchanged.

The current full edited-map candidate is `E:/BBTK-Map-Studio/Builds/build-test-92f2b962efea43bbabbe5c3ada589cee`. Source export/reconciliation and npm logic passed; the full93 browser command suite is still running at this checkpoint. Publication remains pending until exact successful CI and live verification are recorded. No native packages/feed are changed by this map batch.

Retain full151 PMD Shiny assets (SpriteCollab4492902b), original Build28 owner tool PNGs, weather/audio/UI/quests, and all17 approved music tracks. `prepare-studio-assets` restores exact approved music from successful Build28 run48558322242 with pinned member hashes and validates full PMD assets. It requires actions:read. Windows/Linux gzip metadata is canonicalized without changing decoded pixels. Music validation requires its exact source audit; do not substitute or re-encode tracks. Local generated assets remain ignored.

Authored Mark moved one tile from1170,727,7 to1169,727,7. Market identity now resolves a unique nearby original city anchor on the same floor (max8), retaining badge-gated stock and field-tool quests. Exact legacy placement, ambiguous/far/cross-floor guards remain. New regression covers these cases. Local GitHub HTTP now uses Windows trusted TLS via PowerShell, credentials on stdin only; no certificate verification bypass.

Original maps/source remain untouched. Only source-backed actors/level/radius/timer and existing-art bare-ground additions are supported; broader terrain/item/UID/teleport/quest editing is still blocked. See MAP-STUDIO-PORTABLE-2.md for actor and portable provenance. Do not claim physical RG Cube or DME private-client GPU QA from headless browser tests.

## Map Studio Portable 2.0 — active checkpoint 2026-12-09

Read [MAP-STUDIO-PORTABLE-2.md](MAP-STUDIO-PORTABLE-2.md) first. Active code is integration/studio-portable-v2-20261209, retaining verified Build18 + Safari Ditto. Actual map/source on E:; Source/Server-Editable is the writable source copy, originals stay read-only. Three-action Vietnamese launcher is BBTK-Map-Studio.cmd; preserve Cloud's 02-Cap-Nhat-Game-Local.cmd build/update behavior. Native Editor27ce9b8 PASS15/15 and installed separately. Local Python95 PASS; full updated-map browser/CI/publication are pending until recorded below. Owner authorized Web update after tests, not Git main merge/tag/version or unverified native package release. See the detailed document for failed candidate evidence, exact source/actor/portable guards and unsupported broader terrain edits.

Older entries below describe their original checkpoints and may contain obsolete paths/bases or earlier publication scope.

## 2026-12-09 — Ready separate editor + managed local test game

Verified code: game d57a4ae996ea10cf87a318659d3bd5c387eee69b; editor fe07ea2572edb6d298dbc505b41b301ec7e7699d. Later documentation commits do not alter those binaries/runtime checks.

- Game64 Python safety regressions on Windows/Ubuntu + npm test PASS: https://github.com/ronvotri/BBTK/actions/runs/48105510135 . Full logic/build/all84 browser commands PASS: https://github.com/ronvotri/BBTK/actions/runs/48105525838 . Deploy SKIPPED.
- Editor15/15 native/QML Windows PASS: https://github.com/ronvotri/DewralMapEditor/actions/runs/48112295794 . Focused7/7 PASS: https://github.com/ronvotri/DewralMapEditor/actions/runs/48112306707 . Exact Save→build→activate and unsaved-map cancellation assertions retained; wait for the whole asynchronous chain and write fixture logs in binary LF. Earlier f666dc6/cf94720 failures were Windows text-log CRLF mismatches; neither failed artifact was delivered as certified.
- Artifact16191873089 SHA2569abc899d3c3163888e9532679f706304fa3af2dddf5e58074eb0679d877070f0 downloaded/read back/extracted into NEW Editor-fe07ea2. Corresponding source/LICENSE/NOTICE preserved. Private catalog copied exactly, profile JSON readback checked. No foreground app or user mouse operation; no manual private-client/GPU QA claim.
- Local delivery: C:/Users/win/Documents/Codex/BBTK-MapSync-QA-20261208/Mo-BBTK-Editor-Sync.cmd ; Mo-Game-Thu.cmd ; HUONG-DAN-SYNC-LOCAL.txt ; private-editor-fe07ea2-receipt.json. Original E: editor/shortcut and old88069f4/A0 launchers/maps preserved. Recovery/profile files are separate.
- In THIS prepared private profile, autoBuild and autoActivate are ON per the requested Save→test-update workflow. General application defaults remain OFF. Full export/logic/84-browser/build is slow (roughly15–20 minutes depending on machine); user can disable automatic options and build once per batch. Newer queued saves/dirty maps prevent stale automatic activation. Nothing publishes online or forces a running game page to reload.
- Managed root is NEW Local-Test-Game, outside protected source/repository/working/baseline/game roots. Stable game/index.html, verified staging/version reuse, exclusive writer lock, interruption journal, dead-PID recovery and OS-owned recovery lock. Modified/extra files, corrupt archives and redirected paths block without deletion. Prior versions can roll back safely.
- Fresh Build-09-Managed PASS all six export/npm-ci/logic/browser-runtime/84-browser/production steps; exact OTBM/two sidecars bound in receipt. Actual live-map activation PASS, other map rejected without state change; repeated activation creates no duplicate copies. Actual Windows crashes before/after full artifact swaps recover correctly. Same-URL A→B→A browser preserves HP77/team/PC/quest/economy, monotonic exploration and bounded startup time; removed added tile1000,1161,6 safely lands1001,1161,6, zero page errors. Disposable saves only.
- Local-Test-Game initially seeded from verified Build-02 only after all three Working-World files matched its frozen backup. Rechecked after packaging: still exact. Original D:/ and E:/ poke.otbm both still SHA256dbb51b8fd94ee19023af3ab997d7fe6e369eef158f226c3c476d5cd1c8ccd25c. Original gameplay checkout stays clean at5f9f184. No merge/tag/version change/deploy.

Overall Map Sync is NOT100%: broader terrain/item/NPC/quest edits, changed spawn definitions/parameters/native scheduler semantics, remaining region population/density tools and broad edited-route coverage still require implementation/certification. Current policies support lossless content, same-Spawn/floor existing monster XY changes and bare walkable existing-art ground additions only. Unsupported imports stay BLOCKED. Original native scheduler engine source has not been found; do not invent parity or treat editor-only definitions as new gameplay species.

## Verified continuation — 2026-12-08

Game81b7ba6:49 Python safety Windows/Ubuntu and full84-browser CI PASS. Editor88069f4:15 native/QML suites PASS. Combined Build-08 full pipeline, restore24 hashes, extra real walking/Pidgey/99-NPC check PASS. Shared caches verified via two offline npm installs, two no-download browser installs and actual game launch. New separate launcher Mo-BBTK-Editor-Moi.cmd/profile/recovery prepared; originals unchanged. See first HANDOFF section for exact CI/artifacts. Prior pending entries below are historical.

Continue broader terrain/item/NPC/quest reconciliation, spawn definition edits/runtime semantics, region hunting tools, mounted save coverage and active Sync/rollback. Current four policies add bare existing-art ground and/or move existing Pokémon inside existing Spawn/floor, preserving old terrain/definitions/quests. Manual private-client/GPU QA remains unperformed; do not relabel offscreen failure as PASS. No merge/main/tag/version/deploy or automatic public web publishing.

## Latest continuation — 2026-12-08

Gameba17b02, editor88069f4. Read the first HANDOFF section. Local47 Python checks and Windows/Ubuntu safety CI48069926855 PASS; ground-only Build-06 full logic/84 browser/final build PASS. Combined Build-08 is still running browser tests after a real Nurse-proof-loader fix (no assertion removed). Check game CI48069941550 and editor CI48069170640 actual conclusions, then restore/verify and prepare latest private package. Do not call Build-07 usable or replace the A0 launcher before native certification. Previous game63ff24a full CI47889099098 is confirmed PASS.

New policies add bare walkable ground without changing any existing terrain/actors, or combine it with same-Spawn/floor Pokémon movement. Source NPC search footprints are derived/pinned; changing an adapter requires explicit review. Existing terrain modifications, new palettes/items/NPC/quest data, runtime scheduling and active Sync/rollback remain unfinished. No original source/map/editor changes, merge, tag, version change or deploy.

## Current continuation — 2026-12-08

Read current HANDOFF and MAP-SYNC-COMPLETION first; older pause instructions are historical. Current game63ff24a, editora0ed7ad. Native15/15 and safety Windows/Ubuntu PASS; Build-05 changed-map full84 browser/logic/export/build and restore PASS, plus final99-NPC overlap/save1 regression PASS. Check full game CI47889099098 exact result before marking it green. All map/editor work remains separate, original game checkout clean.

Next substantive work: broader terrain/item/NPC policies and overlay reconcile (do not disable fingerprints), runtime use of source radius/respawn with native-vs-offline distinction, remaining region population/density tools, then atomic local active-runtime Sync/rollback. Current auto Save creates isolated test builds only; users can build terrain in editor, but unsupported imports stay BLOCKED. Local new launcher/profile is ready, manual private-map/GPU QA incomplete; local offscreen dialog had1x1 geometry/exit7 despite Windows native CI passing. Do not replace original E: shortcut blindly. No merge/main/tag/version/deploy.

## Đã tiếp tục — 2026-12-08

Yêu cầu hiện tại là tiếp tục hoàn thiện; xem đầu HANDOFF.md mới nhất. Chờ native d31209a và pipeline C:/Users/win/Documents/Codex/BBTK-MapSync-QA-20261208/Build-02, sửa lỗi thực tế. Game16752ea có safe landing/save1 và gate collision; chưa hỗ trợ nhập map có chỉnh nội dung. Không nhầm các kết quả local/QML với chứng nhận portable mới hoặc tự Sync đã xong.

## Tạm dừng để chủ dự án xây map — checkpoint bàn giao

Chủ dự án yêu cầu dừng phát triển tạm thời để tiết kiệm tín dụng; phiên Cloud tiếp theo chỉ hướng dẫn xây map. Prompt đầy đủ: [CLOUD-MAP-BUILDING-GUIDE-20261207.md](CLOUD-MAP-BUILDING-GUIDE-20261207.md).

Editor branch feature/bbtk-editor đã push checkpoint7bec549; latest portable mới CHƯA được chứng nhận. Run47858847110 dừng ở lỗi trùng tên biến fixture portrait trong test C++; đã đổi tên fixture, chưa chạy lại. Local palette QML44/44 PASS; model/QML focused run47856455640 PASS5 suite. Bản source24a3cde đã PASS đầy đủ13 suite trước các bổ sung mới. Không thay shortcut đang dùng bằng mã mới chưa kiểm đủ.

Giữ shortcut hiện tại (f5ccd98 → Verified-GUI-World); hướng dẫn tạo bản sao riêng để xây. Cửa sổ QA8512f2f có thể đang mở Lock-GUI-World; không đóng/ghi đè mất công việc người dùng. Không có chứng cứ GUI khóa terrain mới vì thao tác bị ngắt khi người dùng tương tác. Build-Test-GUI-Lineage-05 và restore đã PASS trên lossless GUI save; map có chỉnh nội dung vẫn chưa được tự Sync vào game. Không merge, tag, tăng version hay deploy. Không cần gửi email.

## Import bản lưu GUI đã qua toàn tuyến — 2026-12-07

Code import `2652ac2` đã PASS CI logic + 83 lệnh browser: https://github.com/ronvotri/BBTK/actions/runs/47835735848 . Safety PASS trên Windows/Ubuntu: https://github.com/ronvotri/BBTK/actions/runs/47835723337 . Local 36 bài Python PASS. Test heal-repair bổ sung SHA256 bytes thực đã chạy riêng trên baseline và candidate GUI; không thay source manifests hoặc nới điều kiện Nurse.

`Build-Test-GUI-Lineage-05` chạy bằng map đã lưu thật qua DME: freeze/backup → Analyze → export → reconcile 1.159.315 đối tượng → npm ci → full npm test → 83 lệnh browser → production build cuối, tất cả exit 0. Hash map/spawn/house thực: c76f2990… / e17c2ba2… / 1af47515…; bằng chứng nguồn dbb51b8f… / b5160566… / 71a924cf… giữ bất biến. Certificate ràng buộc pack và file binding. Đã restore 24 file artifact vào `E:/BBTK-Edition-Sync/Verified-Web-Preview-05` và kiểm hash; artifact không có qa.html. Nguồn thử đã khôi phục đúng bytes của receipt sau test bổ sung, dist không bị sửa.

Editor `43d0ef1` PASS 11 CTest: https://github.com/ronvotri/DewralMapEditor/actions/runs/47833083502 . Đúng portable đã thử GUI Save → Build Test → Cancel: nút/trường khóa khi chạy, hủy giữ INCOMPLETE và không có receipt. App đã đóng sau lưu. Khóa terrain `8512f2f`, manager duplicate/range `35de821`, favorites/recent `e225f60` đang qua CI; chưa coi là portable đã chứng nhận.

Policy hiện tại chỉ là **lossless-editor-save-v1**: đổi tile/actor/quest/opaque metadata thực tế vẫn bị chặn. Còn nhóm variants, bulk preview/undo, chọn cha Spawn chồng lấn, đầy đủ adapter NPC/quest, runtime radius/respawn, vị trí save cũ và Sync/rollback runtime đang dùng. Không merge main, tăng version, tạo tag hoặc deploy. Checkout gameplay gốc vẫn sạch tại `5f9f184`.

## Đang kiểm chứng import lossless — 2026-12-07

Code mới đối chiếu toàn bộ semantic inventory và runtime export trước khi chứng nhận một lần lưu DME không đổi nội dung. Không thay hash lịch sử trong source manifests. Certificate gắn với SHA256 world pack, hash map/XML thực tế và mọi file binding đã kiểm; build và runtime kiểm lại. Tile, actor, town, house hoặc opaque metadata đổi vẫn bị chặn bởi policy này.

Đã kiểm local: 35 bài Python PASS (gồm hủy worker Windows, giữ source/private save, restore artifact, chống alias/hash lỗi); full `npm test` baseline PASS; runtime xuất mới đã PASS full logic sau sửa dependency Node. Exporter dùng `assets/legacy-font-map.json`, sửa lỗi đường dẫn máy cũ làm hỏng dấu lời thoại. Full pipeline riêng + browser candidate và Windows editor CI đang chạy, chưa coi là checkpoint hoàn tất.

CLI có `build-test` (freeze/backup → Analyze → export → reconcile → copy tracked public inputs → npm ci/test/browser → production build) và `restore-build` (chỉ khôi phục artifact đã kiểm vào thư mục MỚI). Không đổi active runtime, origin hoặc save schema; không merge/deploy. Build Test hiện chỉ hỗ trợ lossless save, không phải nhập mọi thay đổi map.

## Map Editor / Map Sync — checkpoint đã xác minh, 2026-12-07

Phạm vi là hai nhánh công cụ riêng. Checkout gameplay gốc vẫn ở `5f9f184`, sạch; không merge main, tạo tag, tăng version hay deploy. Hash map nguồn D:, map/XML gốc E: và Working đã được kiểm tra lại, không đổi.

- Game code `ed31880`: 28 bài Python, `npm test` và toàn bộ 83 lệnh browser CI PASS. [CI đầy đủ](https://github.com/ronvotri/BBTK/actions/runs/47695561382), [CI Map Sync](https://github.com/ronvotri/BBTK/actions/runs/47695556644).
- Editor code `f5ccd98`: cả 11 suite native/QML/service/format/selection PASS. [CI Windows](https://github.com/ronvotri/DewralMapEditor/actions/runs/47694493164). Đo sau khi mở cửa sổ thật: dialog 760×640, content 744×607, form rộng 744, valid=1. Chốt từ chối lưu Original Source/baseline được test bằng file tạm.
- Đúng gói portable đó đã chạy GUI Save Map → Backup Map → Analyze Changes trên bản sao mới. Backup trực tiếp và backup của Analyze đều kiểm đủ hash 3 file. Báo cáo: cấu trúc/XML PASS, 270 tên nguồn, 254 điểm liên kết, 9 cảnh báo fingerprint cần rebase, chỉ 1 metadata đổi. `runtimeWritten=false`, `runtimeReady=false`.
- Kéo Pokémon thật, lưu rồi Undo/lưu đã được đối chiếu toàn map: chỉ Pokémon đổi vị trí; sau Undo không còn khác biệt semantic. Bằng chứng ở các checkpoint dưới.
- Runtime thử riêng với world pack mới: 83 lệnh browser PASS, nhưng full logic suite vẫn FAIL tại assertion fingerprint Nurse không đổi. Không được gọi candidate đó là bản phát hành đạt chuẩn.
- Artifact editor SHA256: `80a75867d69da208235ea9c2eed2bab3326fcafd9a7ba69a578fe6dea5628b25`. Có source/LICENSE/NOTICE tương ứng; client/profile local không nằm trong artifact công khai. Xem `docs/BBTK-EDITOR-VI.md`.

Còn thiếu: khóa terrain; chọn cha khi đặt cọ trong Spawn chồng lấn; palette nhóm/yêu thích, manager và bulk tools; reconcile overlay đầy đủ; kiểm định gameplay/sprite/collision/đường quest; runtime radius/respawn; vị trí save cũ; Sync/Build Test và rollback runtime. Các mục bên dưới là lịch sử, không thay thế trạng thái Map Sync mới nhất này. Bản cập nhật tài liệu không đổi các cây code đã test.

## Real GUI editing and isolated runtime QA checkpoint (2026-12-07)

Actual editore0ac752on a restored copy: drag Pidgey40-45from1263,902,7to1264,902,7in Pokémon Only; save and inventory the full map. Exactly1monster is removed and1added. No tile, Spawn, NPC, House or Town changes. Undo once, save and compare again: ZERO semantic changes. OriginalDsource and existingEMap/Working hashes remain unchanged.

Isolated tracked-code archive with the staged exported world pack: build succeeds, full npm test still FAILS at the unchanged heal-repair fingerprint assertion.16subsequent logic/audit commands passed independently. Entire83-command browser suite passed headlessly on this staged pack, including source routes/save1/shops/Gym/clan/controller fixtures; no physical-device claim. This remains a BLOCKED QA candidate, not a released runtime.

Restore-copy additionally refuses Windows case aliases before creating a destination.28Python tests pass locally. Editor geometry/baseline-save follow-up is still awaiting final native CI and repeat actual GUI analysis; see the fork handoff. Runtime reconciliation remains pending; original source evidence must not be rewritten to make tests pass.

## Manifest fingerprint review and staged-runtime QA (2026-12-07)

An isolated runtime archive with the newly exported world pack builds, but npm test correctly FAILS at tests/heal-repair.cjs: the edited map hashc76f does not equal the original source proofdbb51. No assertion was changed. All16remaining logic/audit commands were also run independently and passed; this does not turn the failing full suite into PASS. This candidate must not be imported/deployed.

Binding analysis now also discovers declared map/spawn/house proofs in source manifests/evidence/placements. Actual-map review reads20structured files, checks9source proofs and254coordinate anchors, and flags9rebase requirements (including Nurse map+spawn proofs).27Python tests pass. Preserve original source evidence: a future reconciliation certificate must distinguish Original Source from Editable World, not overwrite historical fingerprints or disable healer/chest guards. Runtime Sync/Build Test remains disabled.

## Structured runtime-binding preflight (2026-12-07)

Analyze now checks254 actual structured bindings from collision overrides, depots, source containers and PC service points. It verifies each provider's source-map fingerprint against the chosen baseline, compares every bound tile semantically, and reports changed/deleted protected tiles as BLOCKED. A changed raw map hash with unchanged anchors is WARNING/rebase-required. No fingerprint or overlay is rewritten. Wrong baseline is BLOCKED, even when the map copies happen to have equivalent terrain.

Real map: original dbb51 baseline to the DME-saved c76f candidate retains all254 anchor tiles; three provider fingerprints need rebase. Choosing c76f as baseline against providers tied to dbb51 correctly produces three baseline mismatches.26 Python tests and npm test pass locally. Source XML checks and runtime binding checks are separate: this is not full overlay reconciliation, collision/reachability, runtime Sync, old-save migration or Build Test certification. Unicode en-dash explicit level ranges are now parsed without changing sourceName.

## Exact source-definition validation (2026-12-07)

Analyze checks monster names against monsters.xml registrations and the referenced XML files. NPCs resolve by exact XML filename alias first, then unambiguous display name. Missing/malformed/wrong-root definitions and unsafe paths are findings, never guessed aliases. Newly introduced failures are BLOCKED; inherited failures remain WARNING. A missing source catalogue is explicitly not-checked. Source hashes are checked during/after validation; no source writes.

On the actual map copies:270 distinct used names,276 XML source files read, PASS with no structural/source-definition findings. This validates source XML references only, not availability of a new species in the offline runtime, DAT/SPR appearance or NPC quest-handler parity.24 Python tests pass locally. Runtime Sync/Build/rollback/save migration remain unfinished and disabled.

## Structural preflight checkpoint (2026-12-07)

Analyze now scans both complete semantic snapshots for duplicate UID, removed UID, missing teleport destination, actor on a missing tile, actor outside its recorded parent, and opaque unsupported tile/item payloads. New failures are BLOCKED with exact coordinates; identical baseline defects are WARNING and resolved baseline defects are counted. Any removed UID requires review rather than guessing its quest purpose. Reports retain full severity counts with bounded detail.

This does not prove walkability, definitions/sprites, stairs, quest reachability, overlay reconciliation or save compatibility. runtimeReady remains false; no Sync/Build/Deploy or source writes were enabled. Actual read-only validation of the map copies (1,153,893 tiles) returned PASS with no structural findings in 8.69 seconds; this is not a performance benchmark. 21 synthetic tests and npm test passed locally. Previous c1638ee also passed full GitHub browser CI.

## Map Editor / Map Sync — trạng thái hiện tại,2026-12-07

Hai worktree tách biệt: game feature/map-sync-pipeline (PR#17), fork editor
ronvotri/DewralMapEditor feature/bbtk-editor (PR#1). Gameplay integration giữ
nguyên5f9f184; không sửa nguồn gốc, thay editor cũ, merge/tag/version/deploy.

Map Sync:18Python tests PASS local, gồm CLI subprocess, inventory/diff, immutable
backup, restore-copy chống hỏng/traversal/ghi đè và stable NPC IDs. Analyze tự
backup đúng sidecar rồi so baseline với bản đóng băng, xuất JSON/text; runtimeReady
vẫn false. Thử lệnh Analyze trên map thật chỉ khác một metadata root, không đổi
terrain/spawn/NPC/house. Restore backup thật đủ3file/hash, chỉ vào thư mục mới.

Exporter staging: nhận --map/--output-root riêng, đúng tên XML tham chiếu, sửa
attribute widths, giữ nativeAttributes, parent/radius/respawn/childZ. Xuất map thật
1153893tile/1990chunk/3097monster/83NPC, không unknown attrs. Readback SHA pack
PASS. Stable NPC IDs giữ83/83 khi đảo thứ tự/XML alias và export lại; không tự đoán
NPC đã di chuyển. Không thay assets/runtime. Các số này là evidence, không giới hạn.

Editor6e979b3 PASS Windows build/portable và7native tests:
https://github.com/ronvotri/DewralMapEditor/actions/runs/47682802647 . Có typed
selection/group ownership/clipboard/undo, search mọi tầng, bảo vệ definition đang
dùng trong mọi map mở. GUI đã kiểm dropdown và Ctrl+S trên bản sao thật; OTBM và
actors giữ nguyên nhưng phát hiện71house size tự đổi98→172 etc. Fix đã PASS native
(size/metadata/geometry/undo/recovery) và lặp GUI Ctrl+S trên bản sao mới: ZERO semantic
diff toàn bộ OTBM/Spawn/NPC/House/Town; đã xác minh sửa lỗi trên map thật.

Editor8902f7f PASS build/native/dialog/subprocess; đã có BBTK→Sync Map: Save Map bảo vệ Original Source,
Backup/Analyze chạy Python bằng exact argv, local report, config settings riêng;
smoke dialog, source-save guard và subprocess PASS. Bản mới hơn đang kiểm thêm
QML Enter-search trước giới hạn10000, hit-test sprite và parent của standalone paste.
Game d171b19 safety CI PASS; full browser đợt mới đang chạy. Mốc ab611ee đã PASS
npm test/full browser: https://github.com/ronvotri/BBTK/actions/runs/47681313140 .
Các commit sau đó phải đối chiếu CI riêng; không gán PASS cũ cho code mới.

Còn thiếu: terrain lock, sprite hit-test/bulk preview/manager đầy đủ, ownership
placement mới; runtime dùng radius/respawn; overlay/fingerprint reconcile và ID
NPC mới/đã di chuyển; validation definitions/collision/quest/portals; save1 safe
landing; Build Test/open/rollback runtime/watcher và GUI QA đầy đủ. Không gọi công
cụ hoàn thiện hoặc cho Sync ghi runtime trước các kiểm tra đó. Xem docs/MAP-SYNC.md.

## Native icons + public Android naming —2026-12-06

Runtime3593afc1cc2a/internal7 passed all jobs and published: https://github.com/ronvotri/BBTK/actions/runs/47643984508 (83 browser commands; Android offline/install-over7→8 and launcher-resource assertion; Windows actual portable smoke; signed metadata/publication).

Android manifest now uses the existing192px Pokeball launcher/round icon. Windows EXE resource editing embeds the multi-size ICO; runtime window icon also uses original app art. No Windows Authenticode signing identity was created. Readback of the actual EXE associated icon32×32 matches the source ICO pixels exactly.

User-facing Android download: https://github.com/ronvotri/BBTK/releases/download/v0.1.35/BBTK-Android-b7-3593afc1cc2a.apk
PC: https://github.com/ronvotri/BBTK/releases/download/v0.1.35/BBTK-PC-b7-3593afc1cc2a.exe
The identical RGCube-named artifact remains in signed feed URLs for compatibility with build5's strict URL validator. It is not a device-specific APK. New installs use Android links. Owner on build5 can receive7 through the existing updater without downloading manually.

Anonymous public-feed check simulated an installed build5: actual Windows update download/hash/cached-ready restart PASS; Android alias actual download matches signed APK bytes/hash. Binaries copied to C:/Users/win/Downloads/BBTK-build7-icons. Evidence generated/native-icons-validation-036.json. No local installation was performed. Permanent signer/game0.1.35/save1/origin preserved; no main/tag/Web changes.

## Automatic native updates LIVE —2026-12-06

Owner explicitly approved enabling the signed native update channel and confirmed Android controller operation on their device. Runtime7de0f18ae68ff8a2d339fafac96f0c12cd9c823b/internal build5/game0.1.35 passed all CI jobs: https://github.com/ronvotri/BBTK/actions/runs/47640631041 (logic,9 native tests,83 browser commands,LAN,Windows portable,Android offline/reload/protocol/install-over5→6,metadata/publication).

Public feed https://raw.githubusercontent.com/ronvotri/BBTK/native-updates/candidate.json is now LIVE. Immutable build5 APK/EXE were added to the EXISTING v0.1.35 release, with its original assets/tag preserved; main/Web deployment unchanged. Anonymous public-feed signature and actual package downloads/hash/cache-ready restart passed using the real Windows update manager. Evidence: generated/native-auto-update-validation-036.json. No binary was installed by the local public-download test.

Install build5 over build3 ONCE (never uninstall). Thereafter native apps check at startup/online/every15minutes and auto-download when auto is enabled. A ready notice appears outside Settings. Apply remains explicit, safe-save guarded; Android system installation confirmation/unknown-source permission is required. Offline play stays available. Native storage remains separate from Chrome; preserve signer/schema/origin. Existing candidate signing identities were NOT regenerated.

Windows/Android files are in C:/Users/win/Downloads/BBTK-build5-auto-update and public release URLs in the evidence. The workflow publish input defaults false: future delivery requires a new internal build and workflow_dispatch publish=true after approved code; metadata job waits for every verification job. Historical disabled-feed/build3 notes below are superseded. PUBLICATION-NOT-ACTIVATED.txt in the signing artifact is a pre-publication planning note, not current feed status; publication job and live signed feed establish activation.

## FINAL native build3 — CI8 PASS —2026-12-06

Runtime e12f385898d3: https://github.com/ronvotri/BBTK/actions/runs/47636652954 PASS cả verify/windows/android/metadata. Bao gồm npm test,9 native tests,82 browser commands,LAN; portable EXE mở game/save1/reload; Android35 emulator offline startup/new-document reload, protocol/APK certificate/hash và cài đè build3→4 giữ save. Lint không bị tắt. Native heap2GiB/workers2 đã PASS.

Gói đã tải và đối chiếu hash tại C:/Users/win/Downloads/BBTK-build3-test:
- BBTK-RGCube-b3-e12f385898d3.apk —38170922bytes —SHA256 6fe8f73aac5c59be020af648b9ae13a493830c476daa2ed88b95bf13f4e0a6ac
- BBTK-PC-b3-e12f385898d3.exe —148955987bytes —SHA256 ba0d7b94b3eb2f9a821073d2bfc5f73c10836e4ae88f70913d356193e7a5aa44

Ánh sáng chính thức mặc định ON, nhớ riêng nhân vật, giữ Flash và save1. Game0.1.35/internal3. APK dùng permanent BBTK signer; EXE chưa Authenticode-signed. Metadata đã ký và kiểm pin nhưng CHƯA publish/activate updater feed. Không merge/tag/deploy Web. Native storage riêng Chrome dù cùng document origin; dùng xuất/nhập JSON. Tiếp theo: chủ dự án thử RG Cube thật, đặc biệt L2/R2/native diagnostics, rồi duyệt durable delivery/feed nếu muốn kích hoạt updater. Chưa chứng nhận cò vật lý hoặc FPS điện thoại. Các status pending/failure phía dưới là lịch sử.
## Checkpoint native/ánh sáng —2026-12-06

Ánh sáng đã chính thức bật mặc định, lưu bật/tắt và ambient theo từng nhân vật trong save1. Chu kỳ OpenTibia vẫn được ghi rõ là tham chiếu, không phải dữ liệu ngày/đêm BBTK đã xác minh. Giữ Flash ưu tiên, giới hạn128 nguồn/512px và fallback.

Bằng chứng đóng gói: commit aff2ec082912929cbd150e789e88f2b3000a53fe, native CI6/run47633639876 đã PASS verify (npm test,9 native tests,82 browser commands,LAN), Windows portable smoke và Android emulator. Android PASS offline startup/reload, signed metadata vectors/APK identity, build3→4 cài đè giữ43210coins/save1. Android APK build3 SHA256:5d89de91ff08752ac079a8d248f7af96e82b58b66a75b0120536759af7c67875; permanent certificate không đổi. Đây là fixture, không phải kiểm tra RG Cube vật lý.

CI6 tổng thể vẫn FAILURE vì tên EXE còn literal macro nên metadata không tìm thấy file. Đã sửa đặt tên bằng PowerShell trước builder ở234bb68; Windows job tiếp theo PASS. Android lượt đó hết heap khi lint; e12f385 thêm heap2GiB/workers2, không tắt lint/assertion. Lượt chốt native CI8: https://github.com/ronvotri/BBTK/actions/runs/47636652954 trên e12f385 đang chạy; phải kiểm kết quả và lấy artifacts đúng commit trước khi công bố toàn pipeline PASS.

Chưa merge main, tạo tag, deploy Web, upload release assets hoặc kích hoạt feed. Game0.1.35/internal build3; updater disabled. L2/R2 chỉ được chứng nhận sau khi chủ dự án thử APK trên RG Cube thật. Các ghi chú WIP cũ bên dưới là lịch sử, không phải trạng thái file hiện tại.
## Native build3 và ánh sáng chính thức — candidate đang kiểm —2026-12-06

Tiếp tục từ05d16b1, giữ permanent signer/public pins và game0.1.35. Internal build3; updater feed vẫn disabled, chưa upload release assets/feed/tag hoặc deploy Web. Có workflow native mới theo nhánh, đầy đủ verify logic/browser/native policy trước jobs Windows/Android. Chưa ghi APK/EXE PASS cho đến khi runner thực sự compile, verify và smoke.

Updater thêm guarded save-before-apply, UI native riêng/SW Web riêng, signed envelope/bounds/hash/rollback/equivocation checks, loại cached-ready cũ khi có candidate mới, tải nguyên gói và giữ binary Windows trước. Android verify APK hash/package/version/certificate trước content URI/trình cài đặt hệ thống; feed chưa kích hoạt vì chưa duyệt durable delivery. Candidate packages dùng Actions artifacts trước, không đổi tag v0.1.35 hiện có.

Ánh sáng đã đưa vào mã chính thức theo yêu cầu mới: bật mặc định (ngày/đêm vẫn ghi rõ OpenTibia tham chiếu, chưa gọi BBTK gốc), toggle/ambient nhớ riêng từng nhân vật qua story save1. Giữ Flash độc lập, giới hạn128 lights/cache512px và fallback. Local compositor/settings/handheld và native-shell browser tests PASS; full82 browser run và native CI đang chờ. Không coi baseline3084d89 là chứng nhận native mới.

Local npm test/test:native và helper Windows thật với file fixture đã PASS ở candidate trước chốt; helper kiểm replace/backup/corrupt/rollback, không chạy binary fixture. Chưa đo RG Cube vật lý; native chỉ merge KeyEvent104/105 cùng thiết bị, trục vẫn diagnostics. Không đổi mapping theo phỏng đoán Chrome.

## WIP APK/PC + updater — chuyển sang chat BBTK — 2026-12-06

Chủ dự án đã yêu cầu DỪNG ở chat PKMSVV và lưu để tiếp tục trong chat BBTK.
Đọc docs/NATIVE-PACKAGING-036.md trước khi nối việc; tài liệu ghi đầy đủ file đã
chuẩn bị, phần thiếu và giới hạn kiểm chứng. Đây là WIP, CHƯA có APK/EXE build,
CHƯA có native CI, CHƯA kích hoạt updater hoặc deploy Web mới.

Đã chốt: được thêm workflow GitHub Actions và tải SDK/runtime trên runner; giữ
version game0.1.35, chỉ tăng mã build nội bộ. KHÔNG hỏi lại hai chốt này.
Signer riêng BBTK và public pins đã tạo; năm Actions Secrets BBTK_* đã nạp.
Giữ nguyên các khóa/pins, không tạo lại hoặc dùng khóa PKMSVV.

Baseline3084d89: npm test + npm run test:browser đầy đủ PASS cục bộ bằng Chrome
đã cài. Chúng chạy với dist baseline trước chỉnh sửa, không phải bằng chứng WIP
native đã hoàn thiện. Ba unit native-pad mới + gamepad-input cũ/syntax PASS.
APK/PC cần hoàn thiện updater, tests, workflow còn là bản nháp và native build/
cài đè QA. Chưa xác nhận L2/R2 trên RG Cube thật. Web public vẫn trạng thái cũ.
Không merge main, không tăng version game, không tạo tag/force-push.

## RG Cube: nguyên nhân thật của L2/R2 và việc cần làm tiếp —2026-12-06 (bàn giao)

**Kết luận từ dữ liệu thật trên RG Cube (chủ dự án tự đo bằng công cụ chẩn đoán trong game):** Chrome Android **không chuyển L2/R2 cho trang web**. Đây không phải lỗi mapping/ngưỡng của game, và mọi giả định layout cò analog ở candidate `11d3447` đều **không khớp máy này**.

Bằng chứng đã có:
- Thiết bị: `retrogame_joypad (Vendor: 484b Product: 1101)`, `mapping:""`, **16 nút / 8 trục**, UA `Android 10; K` Chrome/158.
- Chrome báo L1 = nút **4**, R1 = nút **5**; ABXY và cần trái hoạt động. Các trục 2–7 luôn bằng 0 khi nghỉ và khi giữ cò, không có nút 6/7 nào lên, không có `keydown` nào. Giữ L2/R2, L2+A, R2+A: không có thay đổi gì ở Gamepad API hay bàn phím.
- Chủ dự án thử **Firefox Android: L2/R2 và tổ hợp hoạt động đúng**, nhưng Firefox lag nhiều, không dùng được lâu dài. Vì thế chủ dự án muốn **chơi trên Cube bằng APK**.
- L1/R1 chuyển được tab Điều khiển ngay trên Cube (điều hướng vai trong menu đã hoạt động ở phần cứng). Chưa có thông tin Select/Start/L3/R3/D-pad trên Cube (số nút chưa đo).

Chưa biết: L2/R2 đến Android bằng KeyEvent (`KEYCODE_BUTTON_L2/R2` 104/105) hay trục (`AXIS_LTRIGGER/RTRIGGER/BRAKE/GAS`); Chrome bỏ qua chúng. Cần đo ở tầng native.

### Đã làm trong phiên này (nhánh `integration/cloud-gameplay-036-20261204`)
- `893f847`: đặt focus menu ngay khi mở cửa sổ (tái hiện và sửa lỗi CI34 `dataset.tab` undefined; local PASS, **chưa có CI**).
- `fb843c7`, `31d730d`, `d0901e5`: công cụ chẩn đoán nằm trong game ở **Cài đặt → Cài đặt điều khiển → Tay cầm → Chẩn đoán tay cầm** (mặc định thu gọn): dòng thiết bị hiện nút/trục gốc đang giữ; **Ghi 20 giây** (JSON `bbtk-pad-record-2`: mẫu nền + chỉ các thay đổi + phím) kèm **Sao chép kết quả**; **Xem nút gốc 40 giây** ghi nhật ký `↓nút5 ↑nút5 trục3+` và tạm khóa điều hướng menu. Không đọc/ghi save, không gửi mạng. Test hồi quy mới: `tests/pad-recorder-browser.cjs` (tay cầm giả; đã thêm vào `test:browser`). Trang `controller-check.html` riêng đã bỏ khỏi source (bản deploy cũ có thể còn cache ở `/controller-check`, vô hại).
- Local PASS (tay cầm giả): gamepad-input, pad-recorder, pad-menus, handheld, control-editor, gamepad, pad-quick-items. **Chưa chạy `npm test` đầy đủ, chưa có CI cho `d0901e5`.**

### Trạng thái public — CẢNH BÁO
Link chính https://bbtk-web.pages.dev/ hiện chạy **bản build của `d0901e5`** (candidate Android `11d3447` + sửa focus + công cụ chẩn đoán), không còn là checkpoint CI32 `1e7ccbe`. Bản này chưa qua full CI. Nếu cần quay lại, build từ `1e7ccbe` và `wrangler pages deploy dist --project-name bbtk-web --branch main`. `main` vẫn `2ab650959c1e6edeb63ba98b60c2fede20f3d839` (0.1.35), chưa merge. Save schema 1/localStorage không đổi.

### Việc tiếp theo (theo thứ tự)
1. Chạy CI cho `d0901e5` (npm test + browser suites); sửa nếu đỏ. Không nới assertion. Trên máy này cần `npx playwright install chromium` mới chạy được test trình duyệt.
2. **APK cho RG Cube** (chưa bắt đầu; máy dev này chưa có Java/Gradle/Android SDK). Hướng đề xuất: vỏ Kotlin mỏng với WebView, bắt `dispatchKeyEvent`/`dispatchGenericMotionEvent` ở native để lấy L2/R2 rồi đẩy vào trang (ví dụ `window.BBTKNativePad`), và để `BBTKPadInput.read` gộp thành nút 6/7. Bản APK đầu tiên nên có chế độ chẩn đoán native để biết L2/R2 đến bằng key hay axis. **Giả định chưa kiểm chứng:** Android System WebView dùng cùng lõi Chromium nên có thể cũng không thấy L2/R2 qua Gamepad API; vì vậy phải lấy từ native. Build có thể dùng GitHub Actions (APK debug) hoặc cài SDK local. Lưu ý lưu trữ WebView tách khỏi Chrome: dùng xuất/nhập JSON save hiện có để chuyển; giữ save schema 1 và localStorage key `pokebbtk-standalone-v001`; không đưa khóa ký hay save lên Git.
3. Phương án không cần APK (nếu cần tạm thời): gán lại hai nút giữ (Controls đã cho remap) sang nút Chrome thật sự báo. Cần đo Select/Start/L3/R3 bằng "Xem nút gốc"; lưu ý ràng buộc `click === itemModifier` và R3 đang là Other.
4. Cập nhật [ANDROID-TRIGGERS-036.md](ANDROID-TRIGGERS-036.md) khi có kết quả APK. Đừng ghi RG Cube "đã hỗ trợ" trước khi chủ dự án thử trên máy.

## Android trigger / Settings candidate —2026-12-06

Current local candidate addresses the owner follow-up: RG Cube/Chrome L2/R2 chords fall through to normal skills, and Settings tabs cannot be switched by controller. [Code-reviewed causes, tests and limits](ANDROID-TRIGGERS-036.md). Local npm test and targeted quick-items/menus/gamepad/editor/handheld PASS; full CI/publication still pending. Previous public runtime1e7ccbe/CI32 remains the deployed checkpoint below until replaced. No physical RG Cube result yet; do not claim Android hardware support is certified.

## Controller menus và lưới nhỏ đã lên Web —2026-12-06

Runtime **1e7ccbe82ff926b6d32879445330de594a7058cd** đã public lên https://bbtk-web.pages.dev/ (deployment **20428f20**, https://20428f20.bbtk-web.pages.dev/). [CI32 PASS](https://github.com/ronvotri/BBTK/actions/runs/47608109804) trên đúng commit: npm ci, source audit, npm test, LAN và **79 browser suites**. CI31 cũng PASS bản điều hướng trước khi chủ dự án yêu cầu thu ô/bỏ chú thích. [Thiết kế/phạm vi](CONTROLLER-MENUS-036.md), [bằng chứng](generated/controller-menus-validation-036.json).

Shop/kho/PC dùng cần trái hoặc D-pad và khung focus; giữ hướng có lặp, giữ xác nhận không giao dịch lặp. L1/R1 chuyển Mua–Bán hoặc Túi–Kho; L2/R2 chuyển loại Mark/trang PC. Chọn món → số lượng → giao dịch; Heather giữ bước xác nhận giá riêng và Back hủy quote. Bag chuyển nhóm bằng vai; Pokédex vào chi tiết/Back về danh sách. Con trỏ không tự bật khi mở menu; cần phải chủ động bật pointer fallback. Giữ nguyên gameplay Other, L3, LT shortcuts/RT items và remap/save1.

Theo phản hồi cuối: màn vuông có hai cột trong từng pane, ô shop44px, kho/PC48px, icon20px, preview22px; kiểm bốn Pokémon và bốn vật phẩm hiện đồng thời ở mỗi bên tại360 vuông. Bỏ chú thích thao tác trong cửa sổ; hướng dẫn giữ ở Cài đặt phím. Thông tin món/cấp và kết quả giao dịch thật vẫn giữ. Dock gameplay không đổi kích thước.

Local npm test, LAN và các suite controller/editor/commerce/parallel-storage/depot/tools/dex PASS. Trên preview và link public cuối,23 file khớp dist và3 suite menus/handheld/quick-items PASS. Save1 giả lập từ cache Web cũ giữ43210 xu/Pikachu33/rawHP87 qua cập nhật có chủ ý và reload offline; HP live88.167 chỉ hồi safe-zone. Hai lượt full-browser Windows trước dừng ở assertion bắt chim và timeout content-ready; các suite đó chạy riêng PASS, không bỏ/nới assertion. Không ghi hai lượt local đó là full PASS; bằng chứng full79 là CI Linux trên commit cuối.

Quick-use **04cec28**/CI30/2845a5fd đã được thay bởi runtime này; cached-upgrade của quick-use cũng đã PASS khi dùng đúng Edge profile. Chưa kiểm RG Cube/tay cầm/điện thoại vật lý; Gamepad API và các vị trí NPC/PC/kho trong bài test là fixtures, không chứng minh đi tuyến tự nhiên.

DME đã setup và kiểm copy riêng: [chi tiết](DME-SETUP-036.md). Native NPC/Pokémon hiện hình;0 semantic tile changes, original world hashes unchanged. Working giữ XML gốc vì DME đổi nhóm spawn chồng lấp và tính lại71 house sizes; same-session reopen có thể kẹt0%, fresh reopen PASS. Không có map edit nào được deploy.

Tiếp tục từ **integration/cloud-gameplay-036-20261204**. Git main vẫn **2ab650959c1e6edeb63ba98b60c2fede20f3d839**/v0.1.35; không merge/version/tag. PR15 vẫn draft trên nhánh Cloud cũ74e83d0, không tự đổi head. Commit tài liệu sau checkpoint không đổi runtime đã kiểm. Các phần thiếu source/gameplay nêu ở các checkpoint dưới vẫn chưa được gọi là hoàn tất100%.

## Gym/NPC và R3 đã lên Web —2026-12-06

Runtime **b9c31687dfdd012d5414052b58c6fabb4fb62765** đã public lên https://bbtk-web.pages.dev/ (deployment **00a3be54**, https://00a3be54.bbtk-web.pages.dev/). [CI28 PASS](https://github.com/ronvotri/BBTK/actions/runs/47595933723) trên đúng commit: npm ci, rà source, logic, LAN và **77 browser suites**. Local npm test PASS;77 browser PASS ở dec2d9c, sau sửa nhỏ giữ field mode thì các suite controller/editor/handheld/Gym/portrait trên build cuối và host thật PASS. CI27 của candidate cũ đã hủy, không tính làPASS.

R3 dùng Other ngay tại con trỏ trong một lần nhấn, giữ Blink/dây thừng đã chọn, giữ nút không lặp; trong menu/L3-party bấm được control dưới con trỏ. Giữ LT+R3 field menu, RT quick-click/items, bàn phím và target guards. Bốn Gym có source nay trả đúng tiền/EXP huấn luyện viên/huy hiệu một lần, giữ thưởng khi ví đầy, phục hồi battle flag sau reload và có mục tiến độ Gym. Sửa26 portrait NPC theo native mask/màu gốc, giữ73 portrait vốn đúng; không thêm sprite/frame hoặc Gym chưa có source. [Chi tiết phục dựng](GYM-NPC-RESTORATION-036.md), [bằng chứng](generated/gym-npc-validation-036.json).

Cả23 file public khớp dist;5 suite liên quan PASS trên link thật. Save1 giả lập trên cache Web cũ giữ43210 xu/Pikachu33/rawHP87 sau cập nhật và tải offline. HP live88.25 là hồi phục safe-zone bình thường. Không dùng dữ liệu/save riêng của chủ dự án. Headless Windows/Linux và giả lập touch/Gamepad API; chưa chứng nhận RG Cube/tay cầm/điện thoại vật lý. Gym dùng approach/level100/controlled-KO fixtures, chưa chứng minh độ khó tiến trình tự nhiên.

Tiếp tục từ **integration/cloud-gameplay-036-20261204**, không từ head cũ của PR15. PR15 vẫn draft trên feature/quest-chest-town-return-036/74e83d0; không đổi nhánh Cloud đang dùng chung. Git main vẫn2ab650959c1e6edeb63ba98b60c2fede20f3d839/v0.1.35; không merge/tăng version/tag. Commit tài liệu sau đây không đổi runtime đã kiểm. Phần thiếu nguồn vẫn còn: Gym/League bổ sung, helper/team Helix gốc,5 outfit gates, UID1000, C++/audio/frame và Cinnabar/map cần chủ dự án chỉnh. Không ghi là100% game gốc; LAN transport chưa phải PvP combat hai người hoàn chỉnh.

## RG Cube / Chrome đã sửa và cập nhật Web —2026-12-06

Runtime **88b147198022d864a167168488bb8e3fd6d476c3** PASS npm test, toàn bộ **75 bộ browser Chrome local** và [CI25 đúng commit](https://github.com/ronvotri/BBTK/actions/runs/47546723081). Link thử https://bbtk-web.pages.dev/ phục vụ deployment **ec61f419** (https://ec61f419.bbtk-web.pages.dev/);23 file public khớp build. Test layout/controller/editor trên host thật đều PASS. Profile save1 tổng hợp cách ly giữ43210 xu/Pikachu33/rawHP87, cập nhật worker rõ ràng và reload ngắt mạng PASS; HP live88.209 là hồi phục bình thường trong safe zone. Không đọc save riêng/database người chơi.

Theo ảnh mẫu chủ dự án: giữ2 hàng6 item/6 skill, tỉ lệ UI tương ứng ảnh RG Cube (44px tại mốc640 CSS px, thu theo viewport nhỏ), neo cụm xuống sát đáy phải; joystick vẫn trái dưới, không đè nút. Kiểm7 cỡ vuông/gần vuông ở DPR2, cả chữ cấp/HP không bị cắt. Bỏ chặn controller chỉ vì mapping khácstandard và bỏ gate hasFocus liên tục; giữ blur/hidden/neutral guards. Hỗ trợ raw/numeric buttons, Android6-axis/hat, chọn thiết bị đang dùng thay virtual pad rảnh; Settings→Điều khiển→Tay cầm có chẩn đoán tên/mapping/số nút/trục và profile trục có Lưu/Hủy, save1. Chuẩn Xbox/Switch/PS, ZL/ZR/L3, manual capture và di chuyển vẫn qua hồi quy.

[Phạm vi và ảnh UI](HANDHELD-INPUT-036.md), [bằng chứng](generated/handheld-input-validation-036.json). Đây là Chrome Windows/Chromium Linux cùng Gamepad API fixtures, **chưa chứng nhận tay cầm RG Cube vật lý**. CI23/24 và các candidate local trước đã được thay sau phản hồi ảnh mẫu/text clipping; không ghi chúng làPASS. Git main vẫn2ab650959c1e6edeb63ba98b60c2fede20f3d839/v0.1.35; không merge/version/tag. Các commit tài liệu tiếp theo không đổi runtime này. LAN combat hai người/Gym bổ sung còn chưa hoàn tất.

## LAN PvP continuation —2026-12-05

Continue from the new `lan-session.js` foundation, not an AI battle presented as multiplayer. Local `npm test` and `npm run test:lan` PASS; actual two-context headless Edge data channels/ICE, allowlisted roster, explicit two-sided readiness and peer close are verified. The module is intentionally excluded from production, so shared Web remains runtime9dbf67d/deployment26049f48. [LAN-PVP-036.md](LAN-PVP-036.md) documents the contract and remaining work: compute combat fingerprint; lock consented battle snapshots; build one authoritative symmetric copied simulation with validated remote intents; synchronize actual arena/control/status/KO; verify no real-save/economy/clan effects and two physical Wi-Fi devices. Do not temporarily swap roles in a live World or reuse ordinary-wild balance as player PvP. Source `pvp.lua` engine-dependent team/return behavior is evidence, not a ready browser simulator. Checkpoint **03828df5589cd07979cc700b8a2696ace1aba65c** is pushed and [CI21 PASS](https://github.com/ronvotri/BBTK/actions/runs/47523938948), including real Chromium/Linux LAN and all74 gameplay browser suites. See generated/lan-session-validation-036.json. The original isEnemy helper rejects two player-owned actors even with different60008 team flags in7 controlled Lua oracle cases; review a symmetric adapter explicitly rather than assuming the native Lua already enables it. The historical Follow/Shredder single-group limitation is superseded by5a51731; the native-relay doc now states that correction. Later documentation-only commits keep the same tested code. No main merge/version/tag/deploy.

## Điều khiển trực quan và lỗi di chuyển đã lên Web —2026-12-05

Runtime **9dbf67dda2d1c5faceee6296d958fd738c0381d4** PASS `npm test`, toàn bộ **74 bộ browser local trên bản đã chốt**, và [CI18 đúng commit](https://github.com/ronvotri/BBTK/actions/runs/47513043204). Link thử https://bbtk-web.pages.dev/ đã cập nhật deployment **26049f48** (https://26049f48.bbtk-web.pages.dev/);23 file public khớp build. Các luồng Nurse/quầy mua Pokémon, tay cầm và editor trên host thật đều PASS. Save/cache bản trước trên profile tổng hợp cách ly giữ43210 xu/Pikachu33/schema1/rawHP87, cập nhật worker và reload khi ngắt mạng PASS; HP sau vào vùng an toàn tăng theo hồi phục bình thường. Không dùng save riêng của người chơi.

Cài đặt → **Cài đặt điều khiển** có tab Bàn phím/Tay cầm, sơ đồ nút3 family và từng hành động; gán nút thật hoặc danh sách, **Lưu/Hủy/Mặc định** tách rõ bản nháp và cấu hình đang dùng. Giữ **ZR/R2/RT** dùng6 item, chạm nhanh để click; không click thừa khi thả sau tổ hợp item hoặc Ném/Hủy. Giữ **ZL/L2/LT** hiện6 phím tắt Túi/Đội/Dex/Map/Nhân vật/Quest. Giữ **L3** chọn Pokémon đang mang rồi thả để gọi; không chọn/cancel/disconnect không đổi đội. Cần trái di chuyển, cần phải trỏ chuột, R3 Other. Phím cửa sổ **B/T/P/M/H/J/I**, vẫn giữ remap cũ và save1.

Sửa Nurse Joy theo tầm4 ô Lua gốc, click trợ tá không script chuyển tới healer thật duy nhất trong phòng; đường đi dùng đúng điều kiện tương tác qua quầy Nurse/Heather. Chỉ tạo crop atlas nhìn thấy, giữ nguyên từng pixel/tầng/cache8MiB/384; phòng tầng3 không còn tạo/xóa hàng nghìn crop mỗi lượt. Hai đầu đất nối chéo giữa hai vật cản tĩnh dùng cùng quy tắc cho manual/path/companion/service route; giữ guard ô đích/actor/nước/gate/tầng. Source map không sửa. Tuyến Jimmy→rương→Jimmy→Lorelei đã đi thật1555 bước/39 skill/16 KO trong ca tăng tốc; đối chiếu đúng4 chặng, mọi bước route, cầu thang và thưởng/reload, không buộc vòng đường cho đủ2000 bước cũ.

[Hướng dẫn và ảnh UI](CONTROLLER-CLINICS-036.md), [bằng chứng tổng hợp](generated/controller-clinics-validation-036.json). Gamepad API được giả lập cho kiểm tự động; chưa kiểm tay cầm/điện thoại vật lý, Bluetooth hoặc mọi driver. Không gọi benchmark headless là FPS máy thật. Git main vẫn2ab650959c1e6edeb63ba98b60c2fede20f3d839/v0.1.35, không merge/version/tag. Các commit tài liệu tiếp theo không thay runtime đã phát hành. Cinnabar vẫn ở MAP-EDITOR-BACKLOG.md để chủ dự án sửa map; Gym/League bổ sung và LAN PvP còn chưa hoàn tất.

## Điều khiển trực quan và ba lớp tay cầm —2026-12-05 (candidate)

Theo phản hồi mới: giữ ZR/R2/RT dùng6 item; chạm nhanh cùng cò để click, sau dùng item không phát click thừa. Giữ ZL/L2/LT hiện6 phím tắt Túi/Đội/Dex/Map/Nhân vật/Quest. Giữ L3 chọn nhanh Pokémon thật; thả để gọi khi đã chọn, cancel/disconnect không đổi đội. Thêm phím B/T/P/M/H/J/I cho các cửa sổ, giữ remap cũ. Cài đặt chung học workflow tab/Lưu/Hủy/Mặc định của Pokémon Chuyển Sinh qua source read-only, có sơ đồ nút chuẩn3 family, capture nút thật, gán riêng từng hành động và chặn xung đột. Source và asset PKMSVV không nhập vào BBTK. Kiểm editor qua4 viewport đã PASS; full local/CI mới đang chờ xác minh. Xem CONTROLLER-CLINICS-036.md. Bản shared chưa thay từ checkpoint clan54cbca98; không merge main/version/tag.

## Tay cầm và lỗi tiếp cận/di chuyển —2026-12-05 (candidate)

Thêm Gamepad standard cho Switch/Xbox/PS: cần trái di chuyển, cần phải trỏ chuột/R3 Other,6 nút skill và cò trái chuyển6 item; cursor click/menu/target/travel controls, deadzone/bộ ký hiệu lưu theo nhân vật. Sửa Nurse Joy theo range4 Lua gốc, chuyển tap trợ tá không script sang healer thật, và dùng chung predicate dẫn đường/tương tác cho Nurse/Heather. Cắt crop atlas ngoài màn hình để tránh LRU thrash phòng tầng3, giữ pixel/tầng/cache. Hai ô trống nối chéo giữa hai vật cản tĩnh nay đi được bằng mouse/keys/actor, vẫn kiểm ô đích, actor, gate, nước, tầng. Xem [CONTROLLER-CLINICS-036.md](CONTROLLER-CLINICS-036.md) để biết bố cục, fixture và giới hạn thiết bị thật. Full local/CI/publication đang xác minh; chưa đổi Web chỉ dựa vào test riêng.

## Clan Kanto đã kiểm chứng và cập nhật Web —2026-12-05

Runtime **79b310296a7c986a6131cd6eed88bf638a81d728** đã PASS `npm test`, toàn bộ **71 bộ browser** và [CI12 đúng commit](https://github.com/ronvotri/BBTK/actions/runs/47501859668). Link thử hiện có https://bbtk-web.pages.dev/ phục vụ deployment **54cbca98** (https://54cbca98.bbtk-web.pages.dev/); cả23 file public khớp build. Preview f3fd909d và host thật đều PASS luồng clan qua thao tác UI, phí thật, bắt KO-first, rank2/save1/journal và ba kích thước mobile mô phỏng. Preview cũng PASS hồi quy Coliseum/NPC practice và chạy RAF3 phút (180007ms,29656frames,18 bước,4 lần skill,3 vùng,36 mẫu,save/reload).

Save/cache offline bản cũ đã kiểm trên profile tổng hợp cách ly: giữ43210 xu/Pikachu33/schema1 và rawHP87; HP sau vào vùng an toàn tăng theo hồi phục bình thường. Cập nhật worker rõ ràng và reload khi ngắt mạng PASS. Không dùng save riêng của người chơi.

Mở **Nhân vật → Clan nguyên tố**. Có9 clan, rank1–5/36 lần thăng hạng và18 trang phục gốc nhận theo tiến độ. Đây là **nội dung offline tham khảo PXG**, không phải Lua clan BBTK được tìm lại; phí chuyển đổi, quota săn và thử thách bản sao Gym được khai báo trong [CLAN-QUESTS-OFFLINE-036.md](CLAN-QUESTS-OFFLINE-036.md). Các ca hoàn tất dùng fixture vật tư/quota gần xong/KO, không chứng nhận chơi tự nhiên đủ mọi lượt farm hoặc điện thoại thật. Không thêm bonus chiến đấu hay placement NPC giả.

[MAP-EDITOR-BACKLOG.md](MAP-EDITOR-BACKLOG.md) giữ Cinnabar và các phần cần chủ dự án chỉnh map; hai item gốc12911/13143 thiếu tên có ảnh đối chiếu, không xóa/chuyển đồ trong save. Việc tiếp theo: Gym/League còn thiếu và LAN PvP hai người; không gọi toàn bộ game đã phục dựng100%. Git main vẫn2ab650959c1e6edeb63ba98b60c2fede20f3d839/v0.1.35, không merge/tăng version/tag. Các commit tài liệu tiếp theo không thay runtime đã phát hành.

## Kanto clan quest adapter —2026-12-05 (candidate)

Nine offline-reference clan paths/36 promotions are implemented in clans.js/clan-quests-036.json with explicit join confirmation, earned rank1/rank5 source styles, atomic actual-loot payments, fresh KO-first captures/PC handling, required-owned-species typed/level hunts, guarded two-team timed sandbox trials and save1/journal pinning. This is new PXG-inspired Kanto content, not recovered BBTK-native Lua or invented native NPC placements. Source availability checks cover every capture/fee/hunt tier; Clefable lacks natural placement, so Gardestrike catches Clefairy and uses existing Clefable evolution. Above100 gates clamp to the owned cap; Wingeon's final Dragonite, converted costs/quotas and scaled native Gym trials are declared adapters. No guessed combat buffs, Bill vocation edits, native sprite size changes or extra skills. See CLAN-QUESTS-OFFLINE-036.md for exact source/adaptation/test boundaries. Full final local/CI/publication results are recorded after validation, not inferred from previous Web publication. Cinnabar and remaining map/placement gaps stay in MAP-EDITOR-BACKLOG.md for the owner's later editor work.

## Owner map-edit backlog —2026-12-05

Owner will edit missing map content later. Record actionable gaps in [MAP-EDITOR-BACKLOG.md](MAP-EDITOR-BACKLOG.md); do not fabricate towns/NPCs/chests or edit the original server. Cinnabar is owner-reported missing; current nine town nodes and teleport aliases do not name it, but generic City1–4 names do not establish terrain absence. No coordinate or replacement island has been invented. Preserve existing coordinates/town IDs/UIDs/save1; re-export/verify source fingerprints, especially Venom, after a future map edit. Clan implementation continues separately.

## Verified Coliseum and practice Web publication —2026-12-05

Runtime9195448ff2c7c67cfe909aa0e6ee7f2198948482 passed local npm test/all70 browser suites and exact-head CI9: https://github.com/ronvotri/BBTK/actions/runs/47490422224. Owner-authorized existing URL https://bbtk-web.pages.dev/ now serves deploymente75ef415 (https://e75ef415.bbtk-web.pages.dev/), with all23 public file hashes matching the frozen build. Initial Cloudflare internal publish failurec84f3a7d retained the old site; identical-build retry succeeded. Actual-host source gate/31-step route, native wild XML AI, KO capture rejection, session save1 restore/exit and NPC practice F1/touch, win/loss/quit/real-save/registry/reload isolation PASS. Route/completion fixtures and physical-device limits are disclosed in COLISEUM-036.md and generated/challenges-validation-036.json. Three-minute actual-preview live-RAF smoke PASS180013ms/29729frames/18moves/4casts/3regions/36samples/reload. An isolated old-production offline cache/save1 upgrades and reloads with network disabled: coins43210/Pikachu33 unchanged; rawHP87 is preserved, later normal safe-zone regeneration is distinguished. No private save was used. Git main remains2ab650959c1e6edeb63ba98b60c2fede20f3d839/v0.1.35, unmerged, no tag. Following documentation-only commits do not alter this runtime.

The source15-wave rules and native loot rolls are implemented with the documented personal25-minute offline session, companion-level gate, immediate completion return and simple Coliseum statistic. Native doPlayerAddSkillTry gives1 try; full custom-engine skill-try→skill-level thresholds are not certified. NPC practice is an isolated offline adapter using four verified lineups, not native multiplayer or proof of eight Gyms. Continue clan rank1–5, additional Gyms/League and actual LAN PvP; do not mark the whole original game100% restored.

## Source Coliseum continuation —2026-12-05 (candidate)

See [COLISEUM-036.md](COLISEUM-036.md). New sessions restore15 source waves,14 single-player spawn attempts, native wave levels/exclusions, exact KO points/drop/skill rolls and the five original gate cells. They opt into registered wild XML AI/helpers rather than the owned six-slot pool; old10-wave saves/Gym/campaign remain isolated. Offline adapter: personal25-minute simulation-time session with explicit menu, pause, timer/enemy/size save1 resume and retryable return. Blackout clears session storage; successful entry ends Safari/PvP state as in Lua. Native rare diamond icons have a separate asset branch/manifest. Full validation/CI/publication evidence is recorded after the final runtime checks, never inferred from the previous checkpoint.

Fresh1146-file data/mods Lua/XML inventory is in generated/feature-source-recheck-036.json. Local has4 Gym teams/vocations0–19 and no literal writers found for clan outfit111–128; lexical absence is not binary/dynamic proof. User permits PokeXGames reference when local is absent, but current PXG tasks/League differ and include non-Kanto content. NPC practice now uses4 verified native Gym teams in a separate World with real-save1/registry/export isolation, fresh copied HP and no permanent rewards or wallet loss. F1/touch, win/loss/exit/retry/reload and small mobile bounds are tested. This is an offline practice adapter, not native multiplayer. Clan rank1–5,4 additional Gyms/League Champion and actual two-player LAN remain unfinished. Do not confuse Coliseum work or source PvP portals with those features. Preserve Git main/version/tag, save1 and existing gameplay. Latest owner authorization permits updating the old Web URL after exact-head verification, without merging Git main.

## Verified Web test publication —2026-12-05

Published the owner-authorized integration runtime5a517310e9c03f8adbfdf53bd49c95d374727a97 to https://bbtk-web.pages.dev/ (deployment https://a28f4b7d.bbtk-web.pages.dev/). Git main remains2ab650959c1e6edeb63ba98b60c2fede20f3d839, v0.1.35, unmerged; no version/tag. Runtime exact-head CI7 PASS: https://github.com/ronvotri/BBTK/actions/runs/47466323618. Local npm test/all68 browser suites PASS. Actual production23 public file hashes match dist; real source-map Rest F6/touch and both independent clone groups/native art/Follow ownership PASS. Actual-host preview live-RAF180011ms/30425frames/18moves/4casts/3regions/36samples/reload PASS. An isolated old-production cache/save1 survives the new runtime, service-worker update and offline reload with coins43210/Pikachu33 unchanged; ordinary safe-zone HP regeneration is distinguished from migration. No private character data was used or published. See INDEPENDENT-RELAYS-WEB-036.md and generated/independent-relays-validation-036.json. Following documentation-only commits leave this verified runtime unchanged.

The two previously unsupported independent creation paths are implemented; do not resurrect that old pending list. Engine-family reference is still not custom native binary parity. Existing bounded offline image/silence/HP adapters remain disclosed. Real physical-phone/full-source-game certification and genuinely absent quest/placement data remain outside this proof. Continue on integration/cloud-gameplay-036-20261204; preserve save1, native90–110% sizing, travel controls and Git main. Prior no-deploy states below are historical; this publication was explicitly authorized by the latest owner request.

## Independent source relays and authorized Web test update —2026-12-05

The owner now authorizes updating the existing bbtk-web.pages.dev URL after checks, without merging Git main or changing version/tag. Follow Me and Shredder Team creation callbacks are implemented with the original before-self order. Groups are transient and keyed by actual caster: one owned clone group plus at most8 reflected/wild groups; Follow networks cap8 groups/8 members. Reflect is consumed once; creation callbacks do not recursively relay. Follow ownership works in both faction directions, retains per-link deadlines on recast, and cleans on owner death/recall/floor/travel. Clone groups retain original12s lifetime,2 images (Scizor branch3), real original outfit fallback, collision, helper buffs/HP and independent cleanup; clones never join party, save1, capture or KO rewards. Existing offline silence/decoy/budget/LOS/encounter/Shiny adapters remain explicit, not proof of custom native engine equivalence. The265 literal bindings retain source checksum/call verification; the former2 unsupported independent creation entries are now empty. See INDEPENDENT-RELAYS-WEB-036.md and generated/independent-relays-validation-036.json. Final local npm test and all68 browser suites PASS on the frozen runtime, including independent source-map clone rendering/ownership and the source-map ship/Venom routes. Verify exact pushed CI, then direct-upload the tested dist to the existing Cloudflare project and verify actual-host bytes and browser behavior. Prior deployment/main notes below are historical.

## Follow Me faction correction —2026-12-05 (unreleased)

Follow-up to bd506c7 (CI5 PASS: https://github.com/ronvotri/BBTK/actions/runs/47407338525). Original `lib/bbtk function.lua:isEnemy` redirects10018 follower allegiance to its owner; original area helper libraries keep follower-centred geometry. Linked target reflection now consumes its marker without hitting its owner. Immediate, control and timed area copies use owner faction while retaining the real wild caster, death/recall/floor/link-expiry checks and shared20-point relay budget. Protection/Emergency Call/Healarea affect the owning pet only inside the exact rounded7x7 area; direct Harden/Recover/Rest stay actor-local. Focus remains consumed on the actual caster. Outgoing copied damage/healing still use documented offline normalization, not native server coefficients. New logic and source-map browser regressions cover this distinction. Final local npm test and all68 browser suites PASS on the frozen follow-up build, including real source-map faction regression. An earlier attempt timed out loading HUD while the build was being refreshed; HUD passed separately and the full frozen-build rerun passed without changing assertions. Exact follow-up CI must be verified before publication. No main merge/deploy/version/tag; independent Follow Me/Shredder Team creation replays remain unsupported.

## Native reference, relay routing and Rest/AOE slots —2026-12-05 (unreleased)

See NATIVE-RELAYS-SKILL-ORDER-036.md and generated/native-schedule-reference-036.json. Local Run.exe PE version0.3.6 matches the selected official historical TFS family; binary equivalence is not claimed. Lua jobs now honor50ms reference minimum, deadline/registration order and identity guards; default defenses use2000ms reference with offline damage caps. XML staticattack90 is bounded legal dancing; all378 targetchange chances are0. Native-only Demon Puncher/Kicker, Evasion and Foresight are polled independently from owned slots, with source intervals/conditions and bounded budgets. All265 literal relay bindings are checked against original raw archive bytes. Target and area callbacks differ; support/control cannot become fake damage, one-shot reflect and existing Follow/clone callbacks retain caps/save/Shiny guards. Independent creation replays for Follow Me/Shredder Team are explicitly unsupported and do not consume entitlement. Rest is visual slot6 in all9 eligible species/forms; stable AOE tails end at6, or5 before Rest. Audit covers220 profiles/199 AOE tails; original cooldown indexes and save1 remain unchanged. Snorlax Sleep Talk stays passive and Dragonite choices remain intact. Final npm test and all68 browser suites PASS locally, including the2414-step ship route,111-step Venom route, actual F6/touch Rest,265 raw-source checksum/call checks and native/relay guards. See generated/native-relay-validation-036.json. Exact pushed-commit CI is checked separately by the integration-only workflow. Continue on integration/cloud-gameplay-036-20261204; no main merge, deploy, version/tag.

## Wild helpers/defenses and absolute size percentages —2026-12-05 (unreleased)

Continue on integration/cloud-gameplay-036-20261204. See WILD-HELPERS-DEFENSE-036.md and generated/wild-helper-local-evidence-036.json:41 allowlisted original files read only; XML hp/Snore/Splash defenses, sleeping Sleep Talk, actor-local support banks, Hide, bounded self/team defense/healing, source integer helper chances and actual-caster immunity handling. Owned info now shows absolute90/100/110% size/HP and inverse speed rather than signed deltas/0%. Save1/native art/owned6+4/private capability and existing balance are preserved. Native scheduler defaults and every cross-actor relay combination remain unverified; do not claim100% engine parity. Final npm test and all67 browser suites PASS locally, including the actual source-map ship/Poison routes, new helper/defense cases and90/100/110% owned-info assertions. Portrait/landscape preview checked; source inventory378/378 has0 missing/drift. See generated/wild-helper-validation-036.json. The integration-only workflow runs on push; verify its exact commit before any later publication. No main merge, deployment, version or tag change.

## Cloud integration —2026-12-05 (verified; not deployed)

Owner's latest handoff: CLOUD-TO-CODEX-20261204.md. Separate integration/cloud-gameplay-036-20261204 preserves74e83d0 and integrates verified wild-ai, isolated joystick repair and quest/bag/Dex work. See CLOUD-INTEGRATION-20261204.md for reproduced failures, source-backed ranged/basic/pool changes, original legacy item icons, private Ultra Bag request and remaining source limits. Verified2026-12-05: runtime0127a1d0bf002e20c6a73b0e4d39089e097acaec / treeb3e903a0c7a6e56bf60c7faa084bac867e5ee155 passes npm test and all67 browser suites locally, and exact-head no-deploy CI3 (https://github.com/ronvotri/BBTK/actions/runs/47384907608) is Success,10m17s. Atomic quota checks now test both registry-write and active-save-write failures in one browser turn, preserving both storage keys and in-memory registry; earlier CI2 failed a live-autosave race across separate snapshots. Three-minute live-RAF smoke PASS180009ms/29718frames/18moves/4casts/3regions/36samples/reload. Actual source-template Abra40–50 resolves base AI while preserving original40–50 level range. Source-map ship route2414 steps and Venom111 steps pass with explicit approach/level/supplies/accelerated-clock fixtures. Fifteen legacy icons decode and real depot transfers/save1 conserve counts. Private Ultra Bag40 JSON stays outside Git/Web/CI; scoped GM one-time equip preserves a current played save and refuses ordinary profiles/larger bags. No real phone or full-original-parity claim. Main/version/tag/shared Web remain unchanged. See generated/cloud-integration-validation-036.json. Git transport was unavailable; the GitHub connector uploaded an identical verified tree and local pre-upload history remains at local/cloud-gameplay-before-api-sync-036-20261204. Later documentation-only commits do not change this tested runtime. No shared deploy/main merge/version/tag. Earlier published90828d1/c7fb3711 remains live. Email request cancelled by owner.

## Latest owner corrections —2026-12-04 (published and verified)

Use SOURCE-SIZE-KEYS-036.md for final decisions: original native sprite pixel sizes,90–110% individuals,3x Fly, no flight/KO shadows, player marker on every map floor, configurable F-key/item/context controls and private-save-only GM. Earlier metre-based rendering/x2/±15%/altitude-shadow notes are superseded. QUEST-SOURCE-RECHECK-036.md records the fresh415-file/1146-inventory/7-mission crosswalk and11 focused quest-browser PASS results. CLOUD-PARALLEL-036.md isolates concurrent Cloud work. Runtime **90828d14ee12b0e9f8d213ce4e69d6a29c9942c2** passed frozen local `npm test`, all **60 browser suites**, and exact-head [CI175](https://github.com/ronvotri/BBTK/actions/runs/47247421484). Published to https://bbtk-web.pages.dev/ as **c7fb3711** (https://c7fb3711.bbtk-web.pages.dev/). All23 public file hashes match dist; actual-host source-size/Fly/no-shadow, cross-floor map, keyboard/remap/manual capture/private-capability GM, movement/skill/mobile Dex/depot checks PASS with zero page errors. Public GM checks use synthetic capability fixtures, never the private owner JSON. The updated private save is outside Git/Web/CI and requires explicit import; no name-based grant or existing-profile overwrite. A3-minute real-RAF smoke on the candidate before final text/alias fixes passed180005ms/28285frames/18moves/4casts/3regions/36samples/reload. No physical-phone or full-original-parity certification. Git main remains2ab650959c1e6edeb63ba98b60c2fede20f3d839/v0.1.35, PR15 draft/unmerged; no version/tag. See generated/source-size-keys-validation-036.json. Later documentation-only commits do not change this tested runtime.

## Owner physique, speed, skill and mobile UI batch —2026-12-04

Owner-directed batch completed: canonical151 dimensions/Speed against a1.7m trainer; persistent0.85–1.15 size/HP/speed tradeoff;375ms walking; Dragonite Hyper Beam active/Sky Storm passive/Twister unchanged; sleep-inducing moves slot6, Snorlax Rest6/Sleep Talk passive; contact-only Lick/Bite/Crunch. Mounted HUD exposes only traversal actions. Depot landscape and mobile Pokedex are redesigned; owned/Dex skill rows open details. Player ground shadow and per-profile native outfit/color previews are included. Bicycle body size is independent of the companion; wild Selfdestruction retains original health costs regardless of defensive size. Save1/source collision/KO-first capture and inventory ownership remain. See POKEMON-PHYSIQUE-036.md and generated/pokemon-physique-validation-036.json.

Runtime 513806e8932a7e1cfd30abd46d798d684418850f passed local npm test, all59 browser suites, and exact-commit CI169 (https://github.com/ronvotri/BBTK/actions/runs/47196321989). Published to the owner-authorized existing URL https://bbtk-web.pages.dev/ as Production c60e3b75 (https://c60e3b75.bbtk-web.pages.dev/). All23 public file SHA256 values match dist. Actual-host physique/feet/shadow, Fly up/down/landing, skill details, sleep/contact rules, mobile Pokedex/depot and independent native character-preview/import/switch/reload checks pass with zero page errors. A3-real-minute live-RAF smoke passed180001ms,38526 frames,18 moves,4 casts,3 regions,36 samples and save/reload. This uses isolated fixtures/QA relocation; it is not30-minute endurance or physical-phone certification. Git main remains2ab650959c1e6edeb63ba98b60c2fede20f3d839 at0.1.35; PR15 stays draft/unmerged. No tag/version bump. Documentation-only follow-up does not alter this tested runtime.

## Character equipment icon alignment --2026-12-04

Owner requested equal-size equipment tiles and clearer icons. Owner refined this again: all four tools/equipment share compact52x52 CSS-pixel bounds and28px centered icons, with no caption or capacity text enlarging the worn bag. Capacity remains in its accessible name/title and equipment chooser. Wardrobe, rope and inventory use dedicated duotone SVG art with accessible labels; the equipped bag retains its authentic native sprite. Empty bag slot follows the same footprint. Portrait and landscape headless touch tests check all four dimensions, accessible captions, native icon decode and equip/reload behavior. No gameplay/capacity changes in this visual follow-up. Runtime 9d0aba05f3e3beebeda72c2256478456bd30264d passed exact-commit CI160 (47172802154), local npm test/full browser suite and focused52x52 portrait390x844/landscape844x390/small568x320 checks. Published to the owner-authorized existing URL as Production00ec0692 (https://00ec0692.bbtk-web.pages.dev/). All23 public file hashes match the local build. Actual-host portrait/landscape equipment, consumption/replacement/legacy reload, hidden-tool recovery and Mark/Heather commerce checks passed with zero page errors. Physical phones were not tested. Git main/version/tag remain unchanged; capacity/acquisition rebalance stays deferred to Cloud.

## Pokebag equipment slot and depot controls --2026-12-04

Owner clarified the worn Pokebag must be a real character slot, not a duplicate inventory entry. World.equipBag consumes one bag, replacement discards old equipment and preserves all other contents; bagEquipmentVersion1 migrates old worn/inventory duplication once without granting missing inventory. Character slot opens an owned-bag chooser; worn bag name remains in inventory header even though its item count is0. Extra unworn copies can be deposited independently. Rejected/stale/same-type equips do not consume copies. Depot panels now use bounded flex layout so header/transfer controls remain inside the viewport. Real touch/native-icon, legacy repeated reload, spare/depot separation and old source/buyer regressions passed. Existing catalog capacities are unchanged; seven-tier balance/default starter/shop stock still go to Cloud. CI156 passed the prior tools-grid patch plus strict viewport-synchronized layout assertions; source155 failure was a premature resize measurement and was not deployed. CI157 exposed two historical NPC reward assertions that still required a nonconsumable equipped inventory copy. Updated them to check real equipment identity, exactly-one consumption, repeated-use rejection and save1 reload; all235 source NPC reward checks pass locally. Product source/capacities are unchanged by this test correction. The later compact-icon runtime below supersedes this checkpoint; CI160 and actual-host publication are verified in the latest section.

## Depot character-tool grid correction --2026-12-04

Owner noticed evolution book/rope still shown in the item-vault inventory grid. Bag and depot now share isInventoryGridItem; evolution/rope entries (including explicit13156/2120 fallbacks) are hidden, and new depot deposits are rejected. Old depot holdings are preserved and can be explicitly recovered through a conditional button using the real guarded withdrawal API; no silent deletion/migration. Character rope and owned-Pokemon evolution still read the real inventory counts. npm test and focused deposit/recovery/rope/reload regressions passed; full browser/CI/publication follow after push. Heather's landscape left party/PC rail was already published by460e474/CI153/Productiond65621a8. Bag redesign remains deferred to Cloud.

## Mark categories and Heather sale UI --2026-12-04

Owner requests visible Mark item-category tabs and easier Pokemon selling. Mark now exposes stock-counted categories and name/ID search; Heather has global party/PC search, sorting, eligibility filters, clear restriction/price cards and cancellable explicit quote confirmation. Transaction backends/prices/save1 remain unchanged. Landscape uses three columns: Mark category rail or Heather party/PC rail on the left, stock/member grid in the center and pinned quote/transaction controls on the right. Mark buy/sell is in the header; portrait layout restores its top tabs. Action areas remain visible with independently scrolling descriptions. Source NPC approach fixtures and a96-member PC test cover actual trades and mobile layouts; see COMMERCE-TABS-036.md. Bag mechanics are explicitly deferred to Cloud: approved tiers Pokebag10, Great20, Super30, Ultra40, Scyther60 (diamonds), Dragonite80 (diamonds), Mew100 (quest). Do not use earlier proposed tier numbers. Current bag capacities/consumption are not changed by this commerce batch. Local npm test/full browser suite passed; final rail layouts and existing services/Heather regressions passed. See generated/commerce-tabs-validation-036.json; Runtime460e4740c60ce71fd7458638cb67b14bf7c4d0cd passed exact-head CI153 (47160454867) and was published to the existing URL as Productiond65621a8. All23 public hashes match; actual-host Mark category/search/buy/sell and Heather96-member search/sort/protected/direct-PC-sale plus landscape source rail/portrait/reload checks passed with zero page errors. No Git main merge/version/tag.

## Character chooser, private save and item depots --2026-12-03

Current batch adds independent save1 character profiles and startup name/sex/level selection; original save remains archived when importing another. Full exploration is only in the privately converted owner save, never a global switch. The source Pokemon already supports Fly. Private save/database/account fields are not bundled in Git/Web/CI. Red SID2589 terminals now expose per-character item storage at51 source placements, separate from Pokemon PC; range/art/fingerprint/collision/quantity/equipped-bag/source-ownership guards apply. Owner follow-up changes both storage windows to parallel panes with desktop double-click/native drag and CDP-tested touch double-tap/drag, retaining guarded quantities, source ownership and last-member safety. Full source-based Gym/geography recheck and dynamic reward-table exporter avoid treating the old fixed Web registry as complete server history. Owner confirms Safari and Fighting Tower are Fuchsia; exact tower placement/source-revision reconciliation remains open. See CHARACTERS-DEPOT-036.md and GYM-GEOGRAPHY-RECHECK-036.md. Owner now authorizes publishing the tested batch to the existing Web URL; Git main/version/tag remain unchanged. Full local npm test and npm run test:browser passed; focused mouse/CDP touch/vertical-scroll and private-save import/export/reload passed. See generated/characters-depot-validation-036.json. Runtime a101595ca2ead02c51b56330be12713d391f441b passed exact-head CI151 (47150019089) and was published to the owner-authorized existing URL via Production796a1e0f. All23 public hashes match; actual-host character selection, mouse/CDP touch transfers and private save import/export/reload/Fly passed with zero page errors. Main remains unmerged. Owner subsequently changed the proposed starter bag to10 slots and requested the full27-bag inventory before redesign; those new bag rules are not applied in this published runtime. Read BAG-DESIGN-036.md before changing capacities/consumption/stock.

## Wardrobe sex-specific names --2026-12-03

Owner caught a bride preview labelled groom. Card text and canvas accessible names now follow the selected sex for wedding and other gendered costume pairs; original look IDs and entitlement gates are unchanged. Wedding female965 is Cô Dâu, male964 is Chú Rể. Focused touch regression verifies labels, preview save isolation, locked wedding entitlement and actual equip from an explicitly owned test fixture. Broader Venom/full-Gym batch08d9ebd passed complete local suites and exact-head CI149 (47127932125). The label follow-up passes local npm test and focused touch checks; exact-head PR CI checks its full browser suite. See OWNER-QUEST-RESTORATION-036.md. No merge/deploy/version change.

## Owner-confirmed Venom and full-GYM costume --2026-12-03

The owner confirmed the actual Poison cave chest1273,964,9/SID1748 by screenshot. Web-only/fingerprint/native-art guarded UID55003 binding now runs the existing level31/30x2160/20000XP/once/home rules; raw OTBM remains unchanged. A111-step real movement/combat route from the source Poison landmark passed with11 defeated blockers (level100/supplies/start fixture, accelerated clock). Owner also requested outfit132 for all current verified Gym badges: four current badges, no invented eight; progress UI, last-badge grant, explicit male/female equip and legacy save1 covered. Other23 outfits retain their gates. Clan rank1-5/Rocket casino/capture135/Halloween/wedding recollections are recorded separately from verified source. Athena source still awards Tyrogue; UID1000 not repurposed. See OWNER-QUEST-RESTORATION-036.md. No main merge, release bump/tag or deploy.

## Clan outfit / chest source research --2026-12-03

Owner clue confirmed:18 of24 locked male/female pairs have nine clan-family titles (base+advanced), while6 are other costumes. XML quest=storage is not a proven quest chain. Bill has17 elemental vocations, no direct grant to these outfit gates; a public matching-name clan helper uses different1816xx storages/tasks. Public Venom uses3551 and different rewards, not BBTK55003. Strict reparse of282892 items finds neither UID/AID1000,55003 nor3551. No alternative OTBM under the supplied folder; original RAR is database-only, not read/extracted. No unlock, replacement placement or runtime patch invented. See CLAN-CHEST-RESEARCH-036.md and generated/clan-chest-research-036.json. Prior gameplay checkpointdc7e7ae passed exact-head CI147; no merge/deploy.

## Local gameplay route/commerce and ship QA --2026-12-03

Safe fast-forward to a969ad2 matched PR15/CI145. Route/commerce checkpoint4de0251 passed exact-head CI146. Built-browser ship round trip:2414 runtime steps,51 blocking Pokemon defeated,86 immediately successful casts,4 ordinary recall/resummon pairs,30 floor transitions including5 source on-use ladders. Chest/report/Dive/80000EXP and save1 reload pass. Athena's six fights, keyboard/touch movement, Mark/bag/Heather/direct PC sale also pass local QA. Campaign start, level100/supplies, badge/material inputs and accelerated clocks are explicit fixtures; no fresh-player balance or physical-phone claim.1146 local code files/map fingerprint re-audited; no new validated chest/outfit unlock evidence. No runtime patch retained where existing behavior passed. See LOCAL-GAMEPLAY-QA-036.md and generated/ship-route-local-qa-036.json. Final local npm test and full npm run test:browser PASS, including repeat ship proof with zero page errors. Exact-head GitHub CI is checked on PR15 after push; CI146 PASS is the preceding checkpoint. **No deploy, merge, tag or version bump under the owner's latest instruction.**

## Roar fear isolation — 2026-12-03

Baseline 519bc97 passed [CI135](https://github.com/ronvotri/BBTK/actions/runs/47048281047). The archived doScare helper only starts its effect and timer if the target is not already scared. Roar now uses the shared reviewed status handler, so only targets accepted by the existing area and combat checks receive the seven-second fear, effect191 and flee origin. Recasting leaves existing fear intact. Regression coverage includes an unselected Shiny that already has fear. Existing offline cast policy, damage budget and save1 are preserved.

## Dark Abra and Crystal Onix campaign fixes — 2026-12-03

Started from 58c4cf5, which passed [CI134](https://github.com/ronvotri/BBTK/actions/runs/47036832799) for the Boost Machine batch. Agatha now fields up to three Dark Abra per round and only as many as remain toward 100. Test the final fight after loading a save at 99/100. Campaign battles require a living summoned Pokémon. Bruno and Agatha keep their rewards claimable when the relevant item stack is full, and grant the item and trainer EXP once after a successful claim. The complete logic suite and focused landscape touch checks passed locally. No original doors or objects were added: their registered Lua is archived, but the supplied map has no matching quest placements. Keep the existing NPC battle paths for offline play.

## Cloud Boost Machine gate and debit — 2026-12-03

Baseline 2f3194b4 passed CI133 (47023369154), npm test/browser and build artifacts; deploy skipped. The original action registers SIDs8684–8686 but only8686 upgrades. Validate the live map ref and exact ready SID before using existing Boost logic; require a successful one-stone debit before mutation. Preserve Eltie stage5, +1/cap50, Gym/travel/proximity, current active-member adapter, effect29 and save1. The focused fixture reproduced8 failed assertions on the baseline and passes40/40 with the changes. Added exact-source unit checks and built-browser map inventory/use checks; new HEAD CI and actual-map placement results pending. See BOOST-MACHINE-036.md. No source writes, invented map coordinates, main merge, version bump, tag or deployment.

## Cloud item effect restoration — 2026-12-03

Baseline handoff1008bd99 passed exact-head CI132 (47009227949), including npm test and npm run test:browser. Source potion.lua emits native magic23 on the receiving creature; all five active potion types previously omitted it. Medicine now anchors effect25 on a living summoned target, or trainer for existing off-field/KO member use (offline adapter). Preserve HP values, 8s cooldown, costs, reserve potion behavior, target and save1. Rare Candy remains the owner's +1-level adapter; original trainer XP, duplicate2272 and timed potion branches are not copied as balance changes. The exact fetched gameplay modules reproduced7 failures and passed52 focused fixture checks after correction. Added logic and built-browser regressions; full CI for the new commit and live deploy are not yet verified. Container has no GitHub DNS/checkout or authorized deploy environment. See ITEM-EFFECTS-036.md and generated/item-effects-cloud-validation-036.json. No main merge/tag/version bump.

## Verified Revive isolation and Cloud handoff —2026-12-03

Runtime9af2062ae5fe768085ffdccdc813190e8df13031 passed baseline/final npm test, full local browser suite and exact-head CI131 (47007888688). Production47829d4e updates the owner-authorized old URL https://bbtk-web.pages.dev/.79 actual-host checks include18 complete original-Lua cases;23 public hashes, save1/mobile/animation/HM/offline reload passed with zero page errors. Revive clears only the selected member's stored/cached cooldowns without retaining reserve timers or extending unrelated deadlines; original effect25 is placed at the trainer. See REVIVE-COOLDOWNS-036.md and generated/revive-cooldowns-validation-036.json. The owner's next session is Cloud gameplay work: read CODEX-TO-CLOUD-036.md/.json first. No main merge, version bump, tag or new asset/database import; physical-phone/full-engine certification remains unclaimed.

## Original Revive cooldown isolation —2026-12-03

Reproduce/fix reserve-member stale cooldowns and active-member cache rebuild extending unrelated timers. Source Revive clears only the selected member's move attributes; preserve other banks/deadlines, current actor/target and save1. Emit original effect25 at the trainer.18 full-Lua source cases and focused real Revive/switch/reload checks passed; complete local/CI/live validation is in progress. See REVIVE-COOLDOWNS-036.md. No main merge, version bump, tag or new asset/database import.

## Verified original unique ownership online checkpoint —2026-12-03

Runtime502afac709de8dec32323cc4495f19eeac1215c3 passed final full local npm test/browser and exact-head CI129 (47004935229). Production2f0c182a serves the owner-authorized https://bbtk-web.pages.dev/;91 actual-host focused checks,23 public hashes, native UI visual review, save1/mobile/HM/animation/offline reload passed with zero page errors. Preserve the real Time Maker stage8/level250 Master Ball unique mark through manual capture, party/PC, reload and Heather's non-sale guard; retain explicit ownership across all9 source-backed Kanto Champion conversions. Old untagged saves remain unchanged. See SOURCE-OWNERSHIP-036.md and generated/source-ownership-validation-036.json. No main merge, version bump, tag, new asset or database import; source hashes unchanged. Full original-engine/physical-phone parity remains unclaimed.

## Original unique ownership continuation —2026-12-03

Restore explicit Time Maker stage8 Master Ball ownership through manual capture, party/PC, save1 and Heather's non-sale guard. Old saves remain untagged unless an explicit source attribute exists. Validate malformed imported tags and expose the restriction in bag/owned info; original costs/odds/balance unchanged. Focused source-oracle/UI checks passed; full local/CI/live verification is in progress. See SOURCE-OWNERSHIP-036.md. No main merge, version bump, tag or new asset/database import.

## Verified source NPC branches online checkpoint —2026-12-03

Runtime9580e85e3705bf241a2fd849587d30731a96017f passed full local npm test/browser and exact-head CI126 (46982828435).307 focused checks also pass on the actual old URL; all23 public file hashes match, save1 reload/mobile bounds/owned animation/8 HM destinations/offline reload pass with zero page errors. Production6fb46085 now serves https://bbtk-web.pages.dev/. Source Bill mastery/reward aliases, actual lock expiry, Suny/Rye/Casino UI and exchange guards are restored;20 furniture offers/9 stone buybacks replayed. All31 current original NPC Lua hashes match the archive and have explicit coverage/owner/source-limit status. See NPC-BRANCHES-036.md and generated/npc-branches-validation-036.json. Main remains2ab6509/package0.1.35; no merge, tag, release bump or new asset/database import. No full engine/physical-phone parity claim.

## Source-supported NPC branch completion —2026-12-03

Restore Bill mastery names/reward aliases, actual Pokéball calendar expiry, mobile lock/nickname choices, Rye price agreement and Casino Coin exchange guards. Replay20 furniture offers and9 stone buybacks.307 focused checks pass; the source inventory accounts explicitly for all31 NPC scripts without claiming full engine parity. Fix literal dollar-token corruption in bundled HTML and syntax-check built inline JavaScript. See NPC-BRANCHES-036.md and generated/npc-source-coverage-036.json. Full validation/publication is in progress; no main merge/version bump/tag, no new art/database import.

## Verified NPC reward art/service online checkpoint —2026-12-03

Runtime5cb13fdfd8c4a93d27f3569f02c84f3a56b6e463 passed exact-head full CI122 (46973645583). Full local group logic/browser passed on77d0594; final label-only mobile cleanup and235 focused checks passed on5cb13fd. Restore original Mew-bag sprite/reward equipment at Time Maker stage7/level210,22 Rikando purchases/23 source bag capacities,24 Hugh individual/sell-all transactions and native previews. Actual-host235 focused checks,23 public hashes, source sprite/mobile visual review, save1 reload and offline reload passed. Production841753bd updates the owner-authorized old URL https://bbtk-web.pages.dev/. See NPC-REWARDS-036.md and generated/npc-rewards-validation-036.json. Source assets isolated on feature/source-npc-rewards-036/5697e59, source read-only. No main merge, tag or version bump.185 unregistered XML are enumerated files (56 NPC,74 Shiny/special,12 legend-folder,43 other), not185 missing species; Kanto scope remains.

## Source NPC reward art continuation —2026-12-03

Restore source Time Maker Mew-bag art and connect its earned stage7/level210 reward to equipment UI; classify23 bags by source XML capacities; make22 Rikando offers reachable with native icons and correct buy commands/exact5-diamond balance.131 focused browser checks and source unit checks passed before final complete-suite verification. Asset extraction isolated on feature/source-npc-rewards-036; no source writes or invented frames. See NPC-REWARDS-036.md. Validation/publication in progress on feature branch only; no main merge/version bump/tag.

## Verified original NPC timer online checkpoint —2026-12-03

Runtime9f423567277aef74a12874720ae91f3c10857d9d passed baseline/final npm test, the complete npm run test:browser suite and exact-head CI117 (46961145495).32 focused checks reproduce/fix due-callback loss, queue rollback/ref release and actual original Brock/gym.lua AFK grace/reset/victory. Productionfc86f83b now serves the owner-authorized https://bbtk-web.pages.dev/; all23 public files match the tested dist. Actual-host32 focused checks, save1 reload, mobile bounds, animated info/HM UI and offline reload passed with zero page errors. See NPC-EVENTS-036.md and generated/npc-events-validation-036.json. No main merge, version bump, tag, new asset or database import. Source-limited restoration gaps and physical-device/engine certification remain explicit.

## Original NPC timer continuation —2026-12-03

Source review found dropped due Lua callbacks and an unconnected original Gym AFK revoke. Restore bounded lossless scheduling, failed-turn timer/ref rollback and battle-scoped watcher cleanup.32 focused checks include the real original Brock/gym.lua fee/lineup/grace/reset/victory flow. Baseline and focused tests passed; full local/browser/CI validation is in progress before updating the owner-authorized old URL. See NPC-EVENTS-036.md. No main merge, tag, version bump, new assets or database import.

## Verified travel/Other online checkpoint —2026-12-03

Runtime c5ec8a289094cbe418f9bb6a651949f6759ab858 passed baseline/final npm test, final complete npm run test:browser and exact-head CI115 (46957248042). The179 focused checks include28 full original-Lua oracle cases. Productiond7e6c4fa updates the owner-authorized https://bbtk-web.pages.dev/; all23 public file hashes match. Actual-host179 focused checks plus save1 reload, mobile portrait bounds, animation/HM UI and offline reload passed with zero page errors. See generated/travel-guards-validation-036.json and TRAVEL-GUARDS-036.md. Source remains read-only; no new asset/database import, main merge, tag or version bump. Original missing source/placement/unlock/frame limitations remain, without a100% parity claim.

## Travel and Other source gates —2026-12-03

Read-only source comparison restored missing Surf/Fly/Ride/Bike PvP/control guards and order.lua sleep/freeze/exact-arena entry conditions for Other/Blink/Control Mind/Flash/Ride/Fly. Rejected commands preserve target, queued cast, actors and save1; existing Flash lifetime remains separate. See TRAVEL-GUARDS-036.md and generated/travel-guards-source-036.json. Full local/CI validation is in progress; deployment follows the tested runtime. Source files remain unchanged; no new assets/database import, main merge, tag or version bump.

## Verified online checkpoint —2026-12-03

Verified runtime ca0c802d20c4f4628136147e184b4802cf7d9f4c passed full local npm test/browser, controlled old-save optional upgrade, and exact-head CI112/113 (46953636044/46953686534). Production8986fb96 now serves https://bbtk-web.pages.dev/; all23 public files match the tested dist. Actual-host headless mobile checks passed boot, animated owned portrait,8 HM destinations, save1 reload, portrait bounds and offline reload, with zero page errors. See docs/generated/online-recovery-validation-036.json for fingerprints and evidence. This updates the owner-authorized existing URL only; Git main remains unchanged and package stays0.1.35. No merge, tag or release bump. Full source parity and physical-phone certification remain unclaimed.

## Original URL online test, offline reload and source healer follow-up —2026-12-03

The owner authorized updating https://bbtk-web.pages.dev/ for this candidate test. Initial be736b9/CI111 was deployed to Production6224d4de and all23 public asset hashes matched. See [ONLINE-RECOVERY-036.md](ONLINE-RECOVERY-036.md). Real-host testing found a canonical308 redirect offline-reload defect, now reproduced and repaired with root fallback/redirect-response normalization/build-isolated cache; explicit update/save behavior remains. Fix the stale update-version label. Add an exact source-proven City2 NPC/machine/temple alias and correct Lua integral coordinate marshaling while preserving fractions/out-of-int32 values.54 new checks run all9 original healer sessions and actual UI/save/chest flows. Full local logic, the complete browser suite and controlled0.1.30 SW/JSON upgrade passed; exact-head CI/live follow-up verification is the remaining publication gate. Prior30-minute evidence is for the earlier runtime only. Git main/package remain0.1.35, PR15 draft; no main merge, tag or version bump. This owner's existing-URL deployment authorization supersedes older no-deploy text for the current online-test scope.

## Original movement/furniture/HM continuation — unreleased0.1.36 (2026-12-03)

Parent b461f85 passed CI107 (46913084541), deploy skipped. Continue draft PR15 only. See [MOVEMENTS-036.md](MOVEMENTS-036.md) and [RESTORATION-FINISH-036.md](RESTORATION-FINISH-036.md). Fix native furniture SID→CID animation lookup; import16 genuine ground states on an isolated source branch; restore snow/plate/Valley/door behavior, original door classifications, recovery town registration, eight HM !tp destinations and four fishing pools/absolute level formula. Source-map/actor blockers and save1 remain.554 new browser checks include181 full-Lua oracle cases (75 plate/72 door/18 HM/16 fishing), actual map/UI flows and atomic failures. Full npm test and npm run test:browser passed locally in headless Edge; added action ledger validation also passed. Final30-minute real-wall-time endurance PASS: 1800005ms, 15 original regions, 179 actual steps, 40 casts, 281745 frames, 359 samples, zero page/chunk errors, bounded caches/queues and save1 reload. See docs/generated/movement-validation-036.json and endurance-movements-036.json.650 separate source-snow steps also verified the512-overlay cap and original map/save preservation. Runtimec021635 passed CI108; exact current-head CI status is maintained in draft PR15. Do not claim original City2 heal-table repair, Venom/UID1000 placement,24 quest outfit unlocks or engine/audio/frame data absent from source. Main/package stay0.1.35; no merge/version/deploy.

## Registered action source and original Pro Box — unreleased0.1.36

Parent d28911a passed CI106, deploy skipped. See [ITEM-ACTIONS-036.md](ITEM-ACTIONS-036.md). Recovered210 action/movement bindings across53 exact Lua scripts (27 nested, zero missing) on a separate source branch; raw reference excluded from Web. Pro Box now follows15 original pool rolls and shared source gender/personal helpers, preserves level30/typed queue, grants once, sends overflow to PC and rolls back late failure.285 targeted assertions include56 full-Lua oracle cases and an actual bag tap/reload. Registered-source coverage is not complete gameplay parity. Full npm test/browser and controlled0.1.30 JSON/save/SW upgrade passed locally; own exact-head CI required after push; PR15 draft, no merge/version/deploy.

## Original Casino and map clock labels — unreleased0.1.36

Parent bf0a969 passed CI105, deploy skipped. See [CASINO-036.md](CASINO-036.md) and [MAP-CLOCK-036.md](MAP-CLOCK-036.md). Restore original3×3/eight-line Casino, exact numeric10000 stake, source callback timings and native lever states, with bounded save1 pending wager/overflow escrow.72 full-Lua oracle boards and115 browser checks cover18 real machines. Map labels now say Mặt đất/Lầu/Hầm while numeric z stays unchanged; minimap shows a persistent HH:mm clock from the existing offline reference cycle, without enabling lighting or changing action timers. Full npm test/browser and controlled0.1.30 JSON/save/SW upgrade passed locally in headless Edge; own exact-head CI required after push; PR15 remains draft, no version/merge/deploy.

## Owned-info animation, skill icons and compact map places — unreleased0.1.36

See [INFO-MAP-036.md](INFO-MAP-036.md). Real walking frames animate on a UI clock without advancing paused gameplay; original icons accompany active/passive skill rows. Map uses translucent plain town text and small shop/heal icons, with no boxed service labels. Nine source OTBM town anchors are verified against eight !tp aliases, with five boat landings and11 exact /gto region anchors; generic City1–4 names remain generic, not guessed Cerulean/Pallet mappings. Discovery/floor restrictions,60% terrain opacity, save1 and prior chest work retained. CI103 on c0e54be passed the chest LF fix; current UI follow-up passed full npm test/browser locally (headless Edge),236 icon decodes, portrait/landscape and controlled0.1.30 JSON/save/SW upgrade/reload; verify its own exact-head CI after push. PR15 stays draft; no merge/version/deploy.

## All original-map chests — unreleased0.1.36

Parent788bf45 passed CI101, deploy skipped. See [CHESTS-036.md](CHESTS-036.md): entire map1,812-container inventory,9 placed chest objects/all7 UID quest registrations,7 newly inspectable empty chest/box objects, Charizard Heart full-stack reward fix and quarantine of unplaced/incomplete UID1000 reward. Keep original loot/gates, real map/collision and save1; Full npm test/browser passed locally in headless Edge, with all source chest/box actions,5 real UID quest placements, parser fixtures and controlled0.1.30 JSON/save/SW reload; own CI pending push. PR15 draft, no merge/version/deploy.

## Native recovery and source personal rolls — unreleased0.1.36

Parent0969f7f passed CI100, deploy skipped. See [SOURCE-HELPERS-036.md](SOURCE-HELPERS-036.md): native Nurse Joy look958/400ms, recovery status/reserve cooldown UI, source doAddStart rolls for new gifts/captures, bounded save1 personal bonuses and one-budget combat integration. Full npm test/browser passed locally:16 native recovery checks,29 personal-roll checks (16 actual Lua oracle cases), existing74 gift/61 transaction checks. Controlled0.1.30 JSON/save/SW upgrade passed; own CI pending push. Keep PR15 draft; no merge/version/deploy.

## NPC source reward initialization — unreleased0.1.36

Parent401cb74 passed full CI99, deploy skipped. See [NPC-GIFTS-036.md](NPC-GIFTS-036.md). Restore source default level5 for new NPC Pokémon and item-specific gender assignment/delivery; retain existing party members, PC overflow, original reward gates/odds and conversion stats. Full npm test and npm run test:browser passed locally in headless Edge, including74 new NPC reward assertions and the prior61 transaction checks. Controlled0.1.30 JSON/save/SW upgrade passed. Own CI pending push. Keep PR15 draft, no main/version/deploy change.

## NPC transaction follow-up — unreleased0.1.36

Parent9cb1e7f passed CI98, deploy skipped. See [NPC-TRANSACTIONS-036.md](NPC-TRANSACTIONS-036.md). Reproduced and repaired Snowy exact-funds refusal, remote original-NPC transactions, Helix stale-member confirmation and Master Ball name typo; remove obsolete campaign-unplayable journal warning. Source prices, boost/lock gates, rewards, catch rules and save1 retained. Full npm test and npm run test:browser passed locally (headless Edge), including61 real NPC transaction checks and preflight actor identity. Controlled0.1.30 save/SW upgrade and reload passed. Follow-up CI pending push. Keep PR15 draft; no main merge/version bump/deploy without owner approval.

## Local Codex continuation — 2026-12-02

Read [LOCAL-SOURCE-036.md](LOCAL-SOURCE-036.md) with the authoritative Cloud handoff. Parent53521f0 passed CI97; local full baseline/Flash128-source tests passed. Original OTBM scan confirms no item UID/AID55003; no replacement placement invented.14 client/global-event source files recovered, four shader registrations/two Rainbow bindings now validated by the build.24 outfit gates remain locked; exact52 level/13 stone Kanto evolution boundary tests added with no rule changes. This follow-up needs its own CI. Main/version0.1.35 and draft PR15 release gate remain unchanged; no merge/deploy authorization.

## Authoritative handoff — 2026-12-02

**Read [CLOUD-TO-CODEX-036.md](CLOUD-TO-CODEX-036.md) first** (machine summary: [CLOUD-TO-CODEX-036.json](CLOUD-TO-CODEX-036.json)). CI #96 on be0bf93 PASS and Endurance #1 on 345c230 PASS (1,800,003ms wall, 99,535 frames, 15 regions, 177 steps, 40 casts, 359 samples, reload). New Flash priority 767138e descendant integrated for Codex handoff, pending full CI. Older sections below are historical; use current head/run status rather than stale "pending" notes. Main remains released v0.1.35, candidate unreleased, save1, no merge/deploy.

## Candidate follow-up — preserve Flash in dense light scenes (CI pending)

Independent 30-minute endurance workflow #1 (46847673773) on 345c230 still running when this checkpoint was prepared. Keep that immutable run and verified PR #15 be0bf93 intact. This descendant adds one correctness safeguard to the opt-in light collector: visible player-activated Flash takes priority over nearest-only decorative sources at the unchanged 128-source cap; coincident rounded light is promoted to Flash without duplicate additive brightness, retaining its exact center. Ordinary lights retain nearest-only policy; floor and viewport rejection unchanged. Pure and browser fixtures cover saturation, later ordinary-source insertion, coincident promotion, bounded keys, actual compositor flag and offscreen/floor guards. This is a local rendering policy, not an original-server behavior claim. No save/gameplay/clock/shader changes, merge, deploy or physical-device measurement. Separate branch feature/flash-priority-036, full CI required after endurance gate.

## Candidate follow-up — wall-clock endurance QA

CI #96 (46838705617), be0bf93, PASS full suite; Seed Bomb/Water Sport/Rain Dance each before=0/after=1/offscreen=0/reentered=1, damage and target retained. Render-only crowd 152 checked/149 culled/one magic, shot, wall lookup; PMD lifecycle 5 tracked actual preloads, expired released, hot/team retained, orphan removed, replacement protected. No physical FPS/RAM certification. New standalone real-wall-time 30-minute Playwright endurance test runs on dedicated feature/endurance-036 push workflow with no deployment; live RAF, original map QA relocation and actual local movement, alternating isolated real source skill casts, rotation, lighting, sampled bounded caches/queues/errors, save/reload. Does not claim an unbroken walking route, natural dense battle, or physical phone test. No production game code or save/version change. Parent PR #15 remains at verified CI #96 until endurance validated; next step review JSON and logs, then fast-forward test/docs if appropriate.

## Candidate follow-up — deterministic projectile viewport regression

CI #95 (46835798712), a6ed080, npm test PASS; browser stopped at tests/seed-rain-browser.cjs:11 assert(r.after>0). Earlier browser checks passed through native-world; new crowd and shader checks not reached. Direct projectile renderer calls after relocating the player bypass draw() camera refresh, so newly added culling makes the prior camera-dependent assertion invalid when the shot is outside the stale viewport. This is the diagnosed fixture risk, not yet a proven runtime fix. Test now explicitly centers the camera on actual interpolated projectile at a valid in-flight time, asserts no pre-birth draw, visible draw, no offscreen draw, visible reentry without queue mutation, preserves original damage/target checks, restores view/clock/queue. No production culling relaxation or skill changes. Combined previously staged animation checkpoint ec2e080 (not yet CI tested) as parent, preserving its work; next full CI must verify both. No merge/deploy or save/version changes. 30-minute endurance not yet run.

## Candidate follow-up — animation cache lifetime (CI pending)

CI #94 (46833237168), 45bf5d0, PASS full suite; 12 ready requests/0 new decodes, corruption retry/shared load passed; actual atlas crop stress 384 entries/1,572,864 RGBA bytes, hot retained/released/recrop exact. Combat culling a6ed080 fast-forwarded to PR #15 and CI #95 (46835798712) running at authoring. This next checkpoint repairs PMD fallback animation lifetime: startup-preloaded sheets now enter the usage registry, expired unused sheets detach source and handlers, orphan timestamps cleaned, stale callbacks cannot evict newer replacements. Preserve existing 60s expiry/10s scan, team, nearby living/fainted-catchable species, and protect the summoned transformed form. No change to original native outfit renderer, image resolution, preload policy, cast timing, save, or game simulation. Browser lifecycle fixture uses synthetic Image entries for deterministic expiration and checks actual tracked preloads if present; no physical memory or FPS claims. New CI required; stage separately while CI #95 runs, no merge or deploy.

## Candidate follow-up — combat viewport culling (CI pending)

Parent 45bf5d0 / CI #94 npm test PASS, browser in progress at authoring. This follow-up skips image/crop requests for native magic, moving projectiles and source walls only when their actual bottom-right-anchored/displaced rectangle is entirely outside the canvas (1px guard), and their DAT light cannot reach the viewport. Same clock, animation frame, caster/floor guards, damage, queue, collision, cap and save1. Capture/field/clone art and generic fallback traces unchanged. Add pure geometry tests and a browser render-only crowd fixture (40 magic, 96 projectiles, 16 walls: 152 records, target 149 culled / 3 image/crop requests), preserving queues and light overlap. Fixture measures avoided requests, not device FPS or a real dense combat benchmark. New CI required; no gameplay/save/version change, merge or deploy. If parent browser still running, retain candidate on separate feature/combat-render-culling-036 branch, then fast-forward PR #15 after parent CI completes (no force).

## Candidate follow-up — map loading and atlas crop cache (CI pending)

CI #93 (46832455566), head f995c79, PASS full npm test/browser/artifacts; deploy skipped. Actual browser repeated 12 identical light scenes: 12 reuses, 12 avoided bubble draws, unchanged pixel; movement/ambient/removal invalidation passed. Follow-up skips async chunk-load calls for already decoded and absent chunks, retains full 3x3 neighborhood and visible floors, clears failed in-flight decode entries for retry, preserves concurrent decode sharing and existing eviction policy. Runtime counters and tests verify 12 ready-region requests with zero new decompressions plus corruption/retry and concurrent dedup. Base map atlas crop cache now uses existing LRU with 384 entries / 8 MiB decoded RGBA budget, releases evicted canvas backing stores and preserves pixel-exact crop on re-decode. Browser tests stress actual original 32px crops, hot entry retention and memory accounting. Does not change map/collision, sprite resolution, spawn density, combat, save1, version, merge or deployment. Large original atlases still load at startup; PMD/native effect memory and full-device FPS remain unmeasured. New CI required.

## Candidate follow-up — exact lightbuffer reuse (CI pending)

CI #92 (46829897786), head d81b1f3, PASS full npm test and browser, deploy skipped. Shader audit across 587 source records: 13 archived client assets (8 GLSL, 5 PNG), zero client module sources, zero lexical binding candidates. Four unbound PNGs remain reference-only; no invented registration. Default outfit palette matches and all four real shader mask pixels passed. This follow-up reduces redundant lightbuffer redraws without lowering image quality: one previous completed frame retained, reuse only on exact viewport/floor/zoom/ambient and ordered source geometry/color match (including fractional movement); multiply onto freshly rendered canvas every frame. Rebuild on changes, release cached frame on off/failure; existing 128-source, 512px, 24-texture caps remain. Avoid repeated clock text formatting when immutable sample/cave state unchanged. Unit and browser tests target 12 repeated frames with zero additional rebuilds/bubble draws and unchanged pixel, plus movement/ambient/removal invalidation. No actual FPS or physical device claim, no gameplay/save/version change, merge or deploy. New CI required.

## Candidate follow-up — shader preview lifecycle and binding evidence (CI pending)

CI #90 (46813639502) on fdd4e20 PASS full logic/browser/artifacts, deploy skipped. Day/night remains optional reference only. Full 050-function.lua helper returns {hours = hours, minutes = minutes} with original while minutes > 60; no consumers outside definition found by lexical scan. Related clock hits were duplicate condition constants, not game gates. No original BBTK clock producer or shader registration yet. Follow-up adds actual trainer palette matrix for the original default outfit shader (Rainbow math unchanged), closes/release preview resources on drawer close, tab switch and document hide, and checks actual visibility before allocating WebGL. Tests cover all four original mask channels, real UI close/reopen, no new save changes. Extended audit across all four verified packs for shader names and client module sources; output test-results/shader-binding-source-audit.json. No automatic gameplay shader, invented entitlements, additional textures in browser payload, merge or deployment. New CI pending.

## Candidate follow-up — optional OpenTibia reference day/night (CI pending)

CI #89 (46812712325) on 4489537 PASS full npm test, browser (including Flash and shader previews), artifact upload; deploy skipped. Clock audit counted 117 original-library, 283 spell, 157 packed gameplay and 30 packed NPC source records (587 including overlapping archives); 5 direct and 6 related lexical hits, no archived C/C++ engine files. No source evidence for actual BBTK world light schedule. Added explicitly optional Settings preview mode for historical OpenTibia reference cycle, based on pinned opentibia/server 33a81ef95a9b407533e0a7ce48aff12204b4f3b1. 60 real active-play minutes, discrete 10s steps/4 game minutes, 250/40 light levels, thresholds 430/1305, bounded 360 samples. Runtime world.clock drives it, no wall clock, timers, save state or gameplay gating. Existing manual modes and default-off preserved; cave 64% local ambient remains. Added deterministic full-cycle, pixel and UI tests and more source context logging; new CI pending. See WORLD-CLOCK-SOURCE-036.md. No claim of original BBTK day/night, no merge/deploy.

## Candidate follow-up — fix World Clock archive source (CI pending)

CI #87 (46811702201) npm test PASS; browser cancelled when the next head superseded it. CI #88 (46812031171) passed earlier gameplay and graphics logic checks but failed the new audit at `packed NPC Lua`: base data does not own originalScripts. Actual runtime src/world.js prepare assigns data.originalScripts = pack.scripts from world-parts. Follow-up changes only audit input: checksum-verified 31-part world pack, actual NPC registry and known Time Maker/Ronny strings asserted; records real NPC count and world hash. No relaxed assertion, no gameplay/save/version change. Earlier CI logged source order.lua Flash and 050-function.lua getTibiaTime() with getWorldTime() followed by a while(minutes > 60) conversion; exact helper tail and server time scheduler still need review. Full browser and audit results must be verified on the new head. Keep draft, no merge/deploy; avoid superseding active full CI.

## Candidate follow-up — world clock evidence (CI pending)

CI #87 on 0e1381ed: npm test PASS, browser still in progress at inspection; do not mark full Flash parity yet. Added independent `npm run audit:world-clock` to the normal test chain, covering raw original-library Lua/XML, all 283 archived spells, packed gameplay scripts, and packed NPC dialogue. Verifies existing archive checksums, separates real-time os.time/date from world-time APIs, logs the known helper and prioritized direct source contexts, writes test-results/world-clock-source-audit.json. Duplicate paths across distinct packs retain provenance. No invented engine constants, no runtime/day-night change, no new payload, save/version change, merge or deploy. See [WORLD-CLOCK-SOURCE-036.md](WORLD-CLOCK-SOURCE-036.md). Verify CI #87 and next head independently, then review source clock consumers and obtain original C++/OTClient module evidence or explicitly label any future reference-only mode.

## Candidate follow-up — creature-bound Flash (CI pending)

CI #86 (46808064830), head 36ef857a, completed successfully. Draft PR #15 remains open; no deployment. See [FLASH-LIGHT-036.md](FLASH-LIGHT-036.md). Replaced legacy saved story.flash camera-vignette toggle with runtime-only creature light [8,215], no timer, source order.lua literal -1. Both Other paths share one guarded action; retain local toggle-off convenience, target lock and six active slots. Actor/member/form replacement, KO, recall and reload do not inherit light; actor replacement on stairs/relocation is a conservative local lifecycle choice, not verified source parity. Gameplay cave compositor runs independently of Settings; 64% cave ambient is explicitly local, DAT lights remain opt-in, old cave vignette remains fallback. Added source assertion/context report plus logic and browser checks. Full CI required; world clock, ambient protocol, exact recall lifetime, real cave map and physical phone remain unresolved. No save schema, version, merge or deploy.

## Candidate follow-up — original GLSL preview (CI pending)

CI #85 (46804414772), head cc6c36e, PASS npm test and full browser suite; deploy skipped. 615 raw light entries, 8927 bytes, 157 map art keys/12 content overlay keys with light data, 69 sources in the temporary browser scene, source [7,206] rendered center RGBA [255,255,160,255], buffer [195,422]. Portrait/landscape/desktop and release passed. Physical devices and original ambient remain unresolved.

See [SHADER-PREVIEW-036.md](SHADER-PREVIEW-036.md). Source archive contains exact map/outfit default and Rainbow vertex+fragment pairs; Rainbow PNG 456x342, shaders deliberately retain original 466x342 constants. Build embeds the 8 exact GLSL texts and selected original PNG. WebGL2 adapter translates only language syntax and explicitly binds matrices, texture/mask, center, and time. Manual Settings preview samples current map or two-layer original outfit; no gameplay shader activation or unlock, no startup GPU work. Added unit checksum and headless real shader pixel tests. Original source order.lua line397–400 confirms Flash `doSetCreatureLight(poke, 8, 215, -1)`; 050-function.lua line141 uses `getWorldTime()` but not its implementation. Next: verify new CI, review Flash lifetime/recall/swap, find actual shader registration and world clock. No merge/deploy.

## Candidate follow-up — opt-in native lighting preview (CI #85 PASS)

CI #83 passed; CI #84 had passed npm test and browser was still running when this follow-up began. See [LIGHTING-PREVIEW-036.md](LIGHTING-PREVIEW-036.md). The Canvas 2D preview uses original DAT pairs, viewport/floor and lifetime guards, bounded current-frame lights, a small compositing buffer and a manual ambient selector. Default off, no save changes, no invented original day/night cycle. Verify CI #84 and this new head independently, including actual visual artifacts and mobile emulation. No merge/deploy.

## Candidate follow-up — native light metadata (CI #84 PASS)

CI #83 (46801598805) PASS: 363 item, 176 outfit, 65 magic-effect and 11 projectile raw DAT tag-22 entries; eight GLSL files and five textures archived; lexical references in order.lua and 050-function.lua. Upstream OTClient 7.80–8.54 attribute shift and ThingAttrLight=21 confirm raw tag 22 contains little-endian intensity/color. The original exact custom client implementation and server world clock are still absent.

See [NATIVE-LIGHT-METADATA-036.md](NATIVE-LIGHT-METADATA-036.md). Build extracts the 615 original pairs into a compact runtime registry; helpers resolve map/overlay IDs, outfits, magic and projectiles, and expose the upstream compatible palette/radius/falloff. Full checksum, source-pair and browser lookup tests are added; no renderer pass or day/night simulation is enabled. Verify new CI before proceeding. No save change, merge or deployment.

## Candidate follow-up — graphics source inventory (CI #83 PASS)

CI #82 (46799503705), head 960c0e9, completed successfully: npm test and full browser suite including the deep NPC transaction test passed; deploy skipped. At least one Champion conversion was actually exercised; inspect npc-content-audit.json for exact supported/missing pairs. This does not certify every source form. Main remains 0.1.35.

See [GRAPHICS-SOURCE-036.md](GRAPHICS-SOURCE-036.md). A read-only source audit now enumerates raw DAT tag 22 candidates, archived GLSL fragments, shader textures and explicit Lua lighting call references from the existing verified archive. It does not implement lighting, assume raw tag semantics, compile shaders, or add assets to the browser payload. New CI must verify the audit and report actual counts. Keep the draft, save1, original map blockers and no deployment.

## Candidate follow-up — Ronny and Shirye (CI #82 PASS; source form coverage still limited)

See [NPC-SERVICES-036.md](NPC-SERVICES-036.md). CI #80 on 57ca893 passed logic/browser; deploy skipped. Restore Ronny's exact diamond trades and paired trainer appearance, Shirye's source-confirmed Champion conversions (800000 xu and +20), guarded quote and transaction tests. CI #81 (46798617445), head 46f2cac, passed npm test and the earlier browser suites but stopped in tests/npc-content-browser.cjs at `Shirye requires at least one supported conversion`. Ronny's deep assertions executed before that failure. The candidate test checked only D.species, whereas World constructs its catalog from D.species and D.extraSpecies (source-derived forms installed by src/content.js). Follow-up checks the actual World catalog and reports missing keys per conversion, preserving the requirement for at least one supported conversion and all cost, boost, lock, stale-quote, rollback and save assertions. This is a test-discovery correction only, not a new Pokémon or gameplay change. The new CI must confirm the actual conversion count and full browser result; do not mark Shirye verified or deploy yet. No version bump, merge or deploy. Keep wardrobe free selection, missing Venom map UID and 24 unverified quest gates explicit.

## Candidate follow-up — Time Maker (CI #80 PASS)

See [TIME-MAKER-036.md](TIME-MAKER-036.md). CI #79 on 010e95e completed successfully, retaining explicit missing Venom map placement and 24 unverified outfit gates. This follow-up corrects the earned-title restoration branch and adds character-summary display plus eight milestone regression checks; no merge/deploy, no version bump. Verify this head independently, distinguish fixture logic from real NPC placement, and retain original map/old-save gates.

## Candidate 0.1.36 — town-return quest chests (UNVERIFIED)

See [QUEST-RETURN-036.md](QUEST-RETURN-036.md) and [WARDROBE-UNLOCK-AUDIT-036.md](WARDROBE-UNLOCK-AUDIT-036.md). CI #78 passed npm test but failed browser at Venom UID 55003, absent from the current exported map despite a registered Lua script. Browser tests now distinguish that explicit source blocker from actual placed chest regression tests; Venom logic coverage is retained. All 24 quest-only outfit storage gates have been inventoried (110–132, 137); no verified award route in the available sources, keep locked. Shiko's existing Rapper storage 102 reward is separately tested. Main remains 0.1.35. Check the new head's CI and old-save behavior; inspect original poke.otbm for Venom. Do not merge/deploy or call full quest parity verified while the source gap is unresolved.

## Current checkpoint 0.1.35

Read RESTORATION-035.md before older plans. Native appearance assets are separately traceable on feature/native-appearance-assets. Full XML44 wardrobe pairs and genuine color masks are connected with source ownership gates. Three active fallbacks now use actual spells/scripts source; Transform remains custom. Archive assets/source-spells contains283 source files and registrations with original bytes. The next work is source-confirmed quest/unlock behavior and lighting/nondefault shader review; do not invent missing addon/swim frames, source stats or soundtrack. Preserve all34 invariants. Check35 own CI/deploy/live/save before release; prior34 main bef0a1a/CI75 including Wrangler/live/save were verified.

Original source acquisition: assets/original-library has61977 original sprites in61 lossless atlases, complete DAT indices/attributes and130 additional gameplay/shader source files; assets/source-spells has283 spell files. All are source reference excluded from dist, with raw-byte/PNG checksums. Cloud can review source without D:. Read RESTORATION-035.md; acquisition is not a claim that every archived script has a working runtime adapter.

## Current lifecycle fix0.1.34

Includes the full33 binding batch and thin pale-red ground target. A reproduced KO→respawn leak is fixed by clearing wild statuses/immunity at the actual core respawn boundary; no player/party save reset. New logic/browser tests exercise this lifecycle. Read SOURCE-PARITY-033.md for scope and explicit adapter limits. Both local34 logic and full browser suites passed. Check34 own CI/deploy/live/save verification;33 PR12/CI72, main CI/deploy73 including Wrangler, and fresh live33 boot were verified.

## Current checkpoint0.1.33

The requested32 pending rules plus Rock n'Rock now have executable adapters; source inventory265 and89 projectile bindings are recorded in SOURCE-PARITY-033.md/generated/source-parity-coverage.json. Zero old inventory pending means bindings, not whole-server equivalence. Read Charm fallback, source defects, finite DOT/clone budgets and geometry exceptions. Sleep Powder reaches verified Sleep Power source via alias. Four active names remain outside moves.lua (three fallback moves and the existing custom Transform); whole-game port limits remain explicit. Target is now the owner-requested pale-red translucent ground ellipse, superseding older circle wording. Run/check33 own full tests, CI, deploy and live save check;32 deploy71 was verified. Historical plans/counts below are superseded.

## Current skill batch0.1.32

SOURCE-BEAMS-032.md records ten new source mappings:232/264,32 pending,198/212 active covered. Projectile/helper inventories remain75/76 pending. Continue active pending rules using actual Lua, including Sand Attack, Sleep Talk, Elemental Hands/Punch, Roar, Venoshock and Metronome. Charm helper definition is absent from supplied Lua; do not invent behavior. Preserve31 UI/source rules. Check32 own tests/CI/deploy; prior31 main a3ee85f passed deploy68/live/save import. Historical counts below are superseded.

## Current checkpoint

0.1.31 source/UI batch supersedes older bag/level/map/catch wording. Read latest HANDOFF and SOURCE-GAMEPLAY-031.md; keep explored-only60% map/save1, party levels/hero-side arrows/header evolution replacing summon, blue-pink genders, bag upgrade inventory and eligible info evolution, source179 blockers/four genuine badges, uniform wild level respawns, quote-aware peace parsing and discrete capture. Verify its actual CI/deploy before calling released. Skill mapping remains222/264,42 pending.

Owner correction0.1.30: upstairs Heather buys player Pokémon, not Mark selling Magikarp/Eevee. Current feature has source look160/script identity, consistent quoted payout and explicit guarded confirmation. See latest HANDOFF/TRAINER-CAPTURE-SERVICES.0.1.29 was verified main15d5dff/CI64/live/save update; check0.1.30's own CI/deploy before reporting release. Historical0.1.29 shop-stock wording below is superseded.

Verified gameplay release0.1.28: main aa14b6ed36a6637006055f0054229eb0402c7fd9, CI/deploy#58 (46672952117) success, live boot and optional production update preserving save confirmed. Current0.1.29 trainer/capture/services feature is documented in TRAINER-CAPTURE-SERVICES.md and HANDOFF.md; check its own CI/deploy before calling released. Source skill mapping222/264,42 pending; native258 animated items and37 projectile entries (3 reviewed rules rendered). Pelipper local audit exists; no new mod art imported. Exact Android stripe is still unconfirmed.

## 1. Historical Cloud starting point

- Repository: https://github.com/ronvotri/BBTK, production branch main.
- Last verified gameplay release: **0.1.23**, commit `f76cfe97ac550c10883a1fd7527f00b4a800705f`.
- GitHub Actions [#41](https://github.com/ronvotri/BBTK/actions/runs/46623295683): build and deploy success; npm ci, npm test, Chromium installation, npm run test:browser, artifacts, Cloudflare authorization and wrangler deploy passed.
- Production: https://bbtk-web.pages.dev/. Last verified workflow deployment succeeded; no physical phone or current live HTTP response was independently measured for this handoff.
- MOVE_VISUAL_COVERAGE:
  - 264 source blocks/rules; 156 manual + 41 strict-direct + 12 strict-area = **209 explicit mappings (79.2%)**, 55 pending.
  - Active unique names 212, covered 180 (32 pending active); 248 learnset names.
  - Timed damage 91; timed area 67; moving area 14; multi-hit 20; status-only 11; support-reviewed 15; target-centered 6; composite 3; species conditional 3.
  - Projectile-pending 75 rules, helper-pending 76 rules; these overlap and are not counts of unique sprites. Pending reasons: area-geometry 19, control-flow-or-local 25, unreviewed-call 9, non-standard-function 1, delayed-call 1.
  - 150/150 ordinary-species runtime balance trials; median 1.25 s, slowest 10.75 s in #41's fixture, not a guarantee of real-world performance.
- Last source SHA-256 recorded: `782caeb5a760c2d3cc129f069ff20bdcc53185337857f58211783476f34ff27d` for packed actions/scripts/moves.lua. Recompute from local pack.
- Scope transition: owner explicitly wants Codex to continue development. Cloud's previous asset-only division is superseded. Keep gameplay and native asset workstreams separate for review; no need to reconstruct already-ported skill code.

## 2. Start safely on the local PC

Read AGENTS.md, docs/HANDOFF.md (latest checkpoint first), this file, docs/SOURCE-PORT.md, docs/COMBAT-6-ACTIVE.md, docs/ANIMATION-AUDIT.md, docs/CODEX-ASSET-HANDOFF.md.

Inspect `git status --short --branch`, `git remote -v`, `git branch --show-current`, `git log -5 --oneline`, `git fetch origin`. Compare local changes against origin/main. Preserve uncommitted work, existing branches and save files; no reset --hard, checkout-over-local-edits, forced checkout or force push. If main advanced, use newest compatible verified main and reconcile; do not roll back to the checkpoint just because the document names it. Make a gameplay feature branch (suggest `feature/skill-parity-next`) based on latest main; use a separate `feature/native-asset-restoration` for DAT/SPR imports. Use existing Node >=20 (CI Node 22). On Windows use the installed headless Chromium or BBTK_BROWSER as documented, not user's keyboard/mouse/foreground UI.

Run baseline `npm ci`, `npm test`, and `npm run test:browser` (install Playwright Chromium if needed). Save actual reports and confirm counts. If local baseline differs, inspect and fix reproducible regression before adding features; do not rewrite assertions merely to pass.

## 3. Source evidence, not guessed behavior

Repo already includes `assets/content.json.gz.b64`: base64 -> gzip -> JSON. Its scripts map contains `actions/scripts/moves.lua`, `lib/area function.lua`, `lib/doDamageElement.lua`, `lib/move effect.lua`, and other helpers. Inspect actual bodies, matrix declarations, source types, target/caster snapshots and callback schedules. Use `npm run audit:source-moves`; `npm test` generates `test-results/move-visual-coverage.json`, source-move-audit.json, source-move-samples.txt and source-delayed-moves.txt. Select pending entries from the full inventory (active first), not solely the 32 excerpts in CI. Cross-reference current `src/balance.js` reviewedFX and `src/content.js` strict compiler. Preserve original source checksums. No arbitrary execution of original server Lua for combat, no guessed helpers or numeric IDs.

## 4. Gameplay next batch (start here)

A. Recover, Softboiled, Roost, Rest: read source healing percentages, source visual IDs, Focus modifier and Rest self-sleep. Keep HP bounded to 100%, local balance (document deliberate percentages), no damage or target loss from healing. Respect sleep immunity rules but verify self-inflicted Rest can actually apply. Focus consumes once; Recover's Psychic/Ghost branch and Rest species variants require tests; do not claim outfit art until available.
B. Nightmare, Dream Eater: source conditional on target sleep; no invented full damage/heal when awake. Verify source base=0 semantics and actual helper before deciding offline adaptation; document chosen behavior, type immunity, Focus, heal cap, no healing on invalid/immune targets. Seed Bomb: source rain and delayed 400ms target-capture callback, bounded healing and damage, protect target identity; source's getCreatureTarget retarget quirk must not cause unrelated or shiny damage offline.
C. Water Sport, Rain Dance: source offensive area callbacks despite existing support classification; preserve snapshot vs live caster center and callback timing. Water Sport one delayed hit per acquired target at 250ms; Rain Dance bounded live phases i=0..random(5,8), interval 800ms, source rain magic. Split balanced damage and cap targets; do not treat as merely weather.
D. Protection, Emergency Call: source allied defense / cooldown reset. Respect one-companion model, Focus semantics, prevent reset loops/self-reset, keep six active skill cooldowns and one cooldown per cast. Charm, Follow Me, Dark Accurate: inspect actual lib helper semantics before implementing; don't confuse charm with canonical attack-down, or overwrite target lock/auto safety. Dark Accurate immunity removal requires explicit bounded behavior and tests across all damage paths; not blanket permanent immunity bypass.

Then continue remaining 55 pending rules. #41 active-first excerpt names (32, not full list): charm, follow me, dark accurate, protection, selfdestruction, nightmare, dream eater, emergency call, water sport, softboiled, roost, rest, rain dance, signal beam, recover, aurora beam, zap cannon, sleep talk, roar, take down, sand attack, venoshock, seed bomb, elemental punch, crabhammer, elemental hands, metronome, mirror coat, miracle eye, night daze, rolling-kick, fighter spirit. Prioritize real active casts, inspect each source and exact matrices. Signal Beam contains a source undefined-pos branch; choose safe documented adaptation. Selfdestruction source species exceptions; Sleep Talk/Metronome random selection must not grant new permanent active slots. Do not treat a mapping count as a gameplay-complete count.

## 5. Native asset workstream (local Codex advantage)

Source directory `D:/3rd bbtk lvl` is read-only; locate the actual DAT/SPR/client version and exporters, do not assume files are present. If absent, continue gameplay and report missing files instead of inventing art or blocking all work.

Follow docs/CODEX-ASSET-HANDOFF.md:
1. Distance-shoot projectiles, correctly separated from magic effects; audit ID -> real sprites, directions, offsets, frames and original metadata, including ID0.
2. Missing special outfits/forms/actions: Hitmonlee/Elite Hitmonlee Jump Kick, Hi Jump Kick visibility, Hurricane/Rollout, Iron Defenses Steelix, Rest poses, and others verified from source. No placeholder art claimed as native.
3. Animated map objects/items, NPC directions and actual available frames. Ordinary doors never emit capture FX.
4. Export versioned separate native animation pack with checksums, manifests, preview contact sheets and missing-ID list. Keep each file below Cloudflare 25 MiB (existing content ~15.6 MB; do not bloat it), hashed offline precache and bounded image caches. Preserve asset credits.
5. Test actual rendering (per-actor timing, direction, interpolation, delayed events, removal/KO/switch, capture guard, mobile memory and offline). Commit exporters/manifests/tests and only reviewed assets. Integrate through a reviewed branch/PR; no direct asset-branch deployment. Do not upload source client binaries, tokens, personal saves or database files.

## 6. Non-negotiable regression gates

- Offline local game; no login, server or online-client modifications. Save schema1, key `pokebbtk-standalone-v001`, old JSON imports intact. No new transient timeline/buff fields in save.
- Six active + four passive maximum, six quick-item slots independent, walking 250ms/cardinal and sqrt2 diagonal, simultaneous joystick+skill touch, mobile portrait/landscape, independent bag/party/owned-info, official `assets/bbtk-loading.webp` 16:9 no crop, fake delay or progress bar.
- **Other target lock**: tap Other/7, hold menu, point/environment commands and Blink preserve valid combat/capture target. Stop auto/pending separately. Field hold persists until intentional cast/retarget/auto. Do not resurrect invalid targets. Do not auto-select another target to mask the bug.
- KO-first capture, real inventory counts, fainted actor retained, Pokédex defeat unlock, capture FX namespace isolation, no ordinary door capture effect. Auto opt-in only, stop before Shiny, no unselected shiny collateral (including reflect, AoE, status, delayed and support). Farm within 5 tiles and canvas visibility; manual/special modes remain distinct.
- Same floor, LOS, range, safe zones, encounter categories, target identity, max 8 opponents per cast. Caster/pet/member/form/KO/recall/floor/travel invalidation. Runtime world.clock, bounded queues, no browser timers for combat. One cooldown and one offline damage budget, split weighted hits/layers, no double KO reward. Preserve immediate versus delayed target/area semantics. Reflect actual attacker only.
- Original source and art must be distinguished from deliberate offline balance, source bugs, unresolved helpers, original projectiles not rendered. Keep parser cap 40 and explicit reviewed caps, reserved magic guard; do not relax recognizer just to increase counts.

## 7. Definition of done and publishing

For each coherent batch, add deterministic source-evidence + runtime tests (both real active-slot and wild where applicable), verify full npm test and headless browser suite, inspect coverage audit and visual artifacts. Report tested names, source lines, actual mapping count, pending counts, projectile/helper gaps, physical-phone vs emulated distinction. Update HANDOFF.md checkpoint, README, package.json/package-lock version only for gameplay release, and relevant audits; don't change approved splash or release version for documentation alone. Commit small coherent changes and push to GitHub non-force after checking remote; owner had authorized main release with automated CI. Use feature branch and PR/checks for new work; only merge reviewed changes, main CI must build/browser PASS before production deploy. Verify deploy job and live build/version when possible. Do not report pending CI as PASS. If blocked, record exact error/evidence and next action, not a fabricated success. Continue locally without waiting for Cloud; pause only for material design choices, missing rights/resources or irreconcilable conflicts.

## Native animation update0.1.25

Owner clarified that the aquarium is only an example: native map/content animation and NPC motion apply across all referenced assets. This runtime work is documented in [NATIVE-WORLD-ANIMATION.md](NATIVE-WORLD-ANIMATION.md), with a machine inventory at docs/generated/native-world-coverage.json. Item/outfit packs now load and precache; do not re-extract or redo them. Continue pending skill batches and reviewed projectile/helper integration; counts remain215/264,49 pending, not complete parity.

## Source corrections and progress0.1.26

Seed Bomb/Water Sport/Rain Dance now have reviewed snapshot/live logic and native projectile0/1 rendering;37 projectile entries load offline,3 rendered rules,75 older pending rules remain. Mapping218/264,46 pending; see SEED-RAIN.md. Source investigation overrides the earlier Emergency Call cooldown-reset assumption:10001–10007 are status storages, move CD is41000+index. Verify actual semantics before support batch. Charm helper is missing from the available Lua definitions; do not invent canonical attack-down.

## Source support0.1.27

Protection/Emergency Call/Follow Me/Dark Accurate reviewed and implemented; source semantics and single-companion adaptations are in SOURCE-SUPPORT.md. Mapping222/264,42 pending. Emergency uses status storages, not41000+move CDs. Charm still lacks doAddCharmTime in available source and remains pending. Continue remaining active source blocks and native projectile/helper timelines; preserve per-hit Dark Accurate charge behavior.

## Owner coastline follow-up0.1.28

See COASTLINE-AUDIT.md for water/bridge/Surf/save fixes and camera pixel-phase hardening. Do not report the exact Android stripe fixed: current desktop headless75 real samples and9 grass scales do not reproduce it. Source skill work remains222/264 (42 pending), resume ranged/native and helper parity after this priority hotfix.

## Owner updates0.1.29

Do not revert persistent single-type ball selection/manual Throw button, character icon tools, map nearest-service routes or Mark floor split. PelipperTown.Mod assets were inspected read-only; trainer presets are flattened and actual farmer customization layers are not packaged. Continue independent source-skill work and a separate source-reviewed asset import when appropriate, retaining notices and contributor records.

## Newly found source inventory omission

A quote-aware read of `moves.lua` finds265 named `moves` branches, but the existing exported metadata/compiler/auditor inventories contain264. The omitted branch is `Rock n'Rock` (double-quoted Lua name with apostrophe); old parsing also merges its effect166/confusion/power9 metadata into Roar. The empty `params` check is not a move and must be excluded. Thus232/264 and32 pending above describe the existing exported inventory only: there is additionally one unexported/unmapped source rule (33 named rules without a mapping). Fix the exporter, compiler and audit together on the next reviewed batch, add a regression for quote matching and branch boundaries, and import corrected packed metadata separately from native art. Do not guess Roar from its contaminated old metadata. This batch leaves pending Roar gameplay unchanged.

CI102 follow-up: full earlier logic checks passed but the new inventory hash assertion failed because Windows export used CRLF while Git checkout on Linux used LF. Exporter now writes explicit UTF-8/LF bytes; .gitattributes pins chest JSON to LF. Exact checksum assertion retained, with an added no-CR regression. Source payload and gameplay unchanged; new head requires its own CI.
