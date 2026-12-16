# Tiếp tục từ Build 35 · 16/12/2026

Nhánh làm việc là `development/build35`. Mã đã phát hành là [7c7256b18d8fd024fafd63c966547adcd945f4ac](https://github.com/ronvotri/BBTK/commit/7c7256b18d8fd024fafd63c966547adcd945f4ac). Tại thời điểm bàn giao, `main` và tag `v0.1.35` vẫn ở `2ab6509`. Push lên `main` có thể tự triển khai Web.

## Sang máy mới

```powershell
git clone --filter=blob:none --branch development/build35 https://github.com/ronvotri/BBTK.git
Set-Location BBTK
git merge-base --is-ancestor 7c7256b18d8fd024fafd63c966547adcd945f4ac HEAD
git status -sb
```

Đọc [AGENTS.md](../AGENTS.md) và [quy chuẩn phát hành](RELEASE-POLICY.md) trước khi sửa. Nếu máy đã có clone, dùng `git fetch origin` và `git switch development/build35` sau khi lưu công việc cục bộ. Tạo nhánh riêng từ đây cho thay đổi tiếp theo.

## Dựng và kiểm tra trên PowerShell

Dùng Node.js 22, npm, Python 3.11+ và GitHub CLI có quyền đọc Actions. Nhạc được phục hồi theo [action hiện có](../.github/actions/prepare-studio-assets/action.yml). Hai gói Build 28 bên dưới chỉ cung cấp nhạc và bằng chứng nguồn. GitHub ghi hạn lưu 10/03/2027 khi bàn giao. Nếu đã hết hạn, cần bản sao đúng hai tệp mà script kiểm tra SHA-256.

```powershell
npm ci
gh run download 48558322242 -n BBTK-build28-web-tested -D .studio-build28/web
gh run download 48558322242 -n BBTK-build28-web-qa-evidence -D .studio-build28/qa
python tools/restore-studio-music.py --web .studio-build28/web --qa .studio-build28/qa
$env:BBTK_REQUIRE_AUDIO_PILOT='1'
$env:BBTK_REQUIRE_MUSIC='1'
$env:BBTK_REQUIRE_MUSIC_SOURCE_PIN='1'
$env:BBTK_MUSIC_SOURCE_AUDIT=(Resolve-Path assets/music-runtime/source-proof.json).Path
npm run build
npx playwright install chromium
node tests/menu-reach-browser.cjs
node tests/pad-menus-browser.cjs
node tests/party-fit-browser.cjs
```

Đầu ra Web nằm ở `dist/index.html`. Chạy `npm test` và `node tools/run-browser-regressions.cjs` để kiểm tra rộng hơn. Khi phát hành, dùng quy trình CI với dữ liệu ký trong GitHub Secrets.

## Trạng thái đã xác minh

- [Web gốc](https://bbtk-web.pages.dev/) và [PC, Android](https://github.com/ronvotri/BBTK/releases/tag/v0.1.35) đã lên Build 35. [Báo cáo QA và SHA-256](BUILD35-QA.json) ghi lại 4 lần chạy CI cùng tệp đã kiểm tra. Dữ liệu kiểm tra save là dữ liệu giả lập.
- Pokédex, hồ sơ Pokémon, túi, shop, biểu tượng, điều hướng lưới và bàn phím tay cầm đã cập nhật. 135/135 bộ trình duyệt đạt. Giữ gameplay, 2.530 skill, khung đội hình tròn, save v1 `pokebbtk-standalone-v001`, package `com.ronvotri.bbtk`, chứng thư và Auto Update schema 2.
- Cập nhật công khai 34 → 35 đã qua trên Windows và giả lập Android 13. Trên Android, updater tải APK, QA cài đè bằng ADB rồi mở lại offline. Người chơi cần xác nhận cài đặt. Chưa đo FPS và tay cầm trên RG Cube hoặc Retroid thật. Không gỡ ứng dụng hay xóa dữ liệu để thử nâng cấp.
- Nguồn quy trình đã chạy nằm trên các nhánh riêng. Xem [đóng gói](https://github.com/ronvotri/BBTK/blob/c66d6120471edcb916ca786d0bb241503bbde09a/.github/workflows/build31-owner-candidate.yml), [Web](https://github.com/ronvotri/BBTK/blob/ec0b0a3067b97f3950232fe0f135ca76a45bad09/.github/workflows/build28-owner-publication.yml), [native](https://github.com/ronvotri/BBTK/blob/4dbe738174f5f4eadbd2d3feb57832e40ba099d0/.github/workflows/build28-owner-publication.yml) và [QA cập nhật](https://github.com/ronvotri/BBTK/blob/3a66162a9ee7e1b3686d8209d67f497a09b27bf7/.github/workflows/android-updater-qa.yml). Khi có bản mới được duyệt, kiểm tra lại phiên bản đang phát hành, tăng số build, cập nhật các tham chiếu cố định và dùng lại quy trình hiện có.

---

# Lịch sử trước Build 35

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

## Build11 — skill FX polish and original ball effects
Owner approved Web, Android, PC Fast build/update after QA. Source changes and exact original goback.lua evidence: docs/SKILL-FX-POLISH-038.md. Build10 release fe1438763cbfcd3c3d36fbef406af2357b17e0bd remains live until all Build11 jobs pass. The pinned signed Build10 feed is checked against actual prior APK and Fast ZIP. Android installs actual Build10, seeds save, installs signed Build11 in place, checks save, then smoke/protocol tests. Windows tests actual Build10 updater and unchanged root launcher with Build11 ZIP. Keep native identity, permanent keys, save schema and map branch unchanged. Web deploy uses tested dist. Physical RP Mini Thunder Wave performance still requires owner verification.

## Build10 CI scope correction
Run 47698015960: Android and Windows jobs SUCCESS (including actual released Fast upgrade). Browser passed active-only quest/marker tests, clan rank flow, full-quality pixel equivalence, handheld and editor tests. Gym browser test failed only because its unscoped `details[data-quest="gym"]` selector matched both the independent HUD tracker and the real journal row. Scope to #questList and assert both distinct elements exist exactly once; preserve real pin, reward, reload and save assertions. No production gameplay code change. Exact approved gate refreshed for correction. Feed stays Build9 until complete QA. Physical RP Mini remains unverified.

## CI correction — Build 10
Run 47697617114: full logic/native unit tests passed; browser/mobile and original Eltie quest passed, Eltie actual upstairs placement (1022,1025,6) reachable by 9-step route. The new Android comment accidentally swallowed the closing brace of dispatchKeyEvent, causing javac failure. Moved brace before comment, preserving pass-through behavior. Quest browser regression opened a details row before the asynchronous toggle callback filled its contents; initialize all visible journal rows even while collapsed and verify both initialized text and visible expanded content. These are source fixes, not skipped tests. Windows real previous-release upgrade QA still unverified at this checkpoint. Exact approval gate moved to this correction. Feed remains Build 9 until all new jobs pass. Physical RP Mini FPS and triggers still unverified.

## Build 10 requested combined Web/Android/PC Fast — 2026-12-07

Previous candidate c9b00b33: native CI 47696164465 all jobs PASS; not published. Owner reported Chrome on RP Mini is smooth and L2/R2 work, APK and Firefox on RG Cube are slower. New candidate removes trigger consumption, uses browser-observed trigger precedence and edge-only native fallback, adds WebView provider/version/accelerated-view readout in existing performance diagnostic. No forced WebView update, no physical FPS claim. HUD/journal only accepted active tasks; no unaccepted/finished entries; quest markers ! for supported unaccepted campaign givers and outstanding Gym leaders across gameplay/minimap/all floors, independent of lighting/fog. Keep quest data, stage gates, NPC identity, save1, APK signer, EXE launcher, old map branch and version. Clan rank tasks show only after actual accept. New regression covers marker/quest filtering and released Build9 Fast -> candidate with actual old archive/updater/unchanged launcher, ephemeral test key. User authorized combined build and release after QA. Exact one-shot publication branch, prior ref and head message; signed native metadata after all jobs; upload verified web dist, deploy existing bbtk-web only with existing Cloudflare secrets. Do not report live until publication and deployment separately verified.

