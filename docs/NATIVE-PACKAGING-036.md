
## EXE launcher correction — 2026-12-07

Owner explicitly requests double-click BBTK.exe, not CMD. Root BBTK.exe is now a small compiled Windows GUI launcher with the existing BBTK ICO; it reads the version pointer and launches the already-unpacked app-N/BBTK.exe directly. No extraction, CMD or PowerShell startup. It uses Windows .NET Framework 4.x, releases the update lock before waiting for the game, and preserves the immutable root launcher when updating app-N. Removed CMD/PS1 launchers from the distribution; PowerShell remains only for verified ZIP installation. Windows packaging now explicitly prepares the current commit's native files, prioritizes verified Fast installation identity, tests launching through the root EXE and reports actual runtime build/commit/update kind. Old CI 47684931691: verify PASS, Windows safe-extraction fixture PASS but real package updateKind assertion FAIL; Android Maven HTTP429 blocked compilation. Added bounded rate-limit-only retry, not a lint/QA bypass. Exact cause of Windows runtime mismatch not yet independently confirmed; new QA emits detailed identity. No build9 publication yet. Same signer, save, game version and map branch. New CI required before release.

# Windows Fast Start / Build 9 — 2026-12-07

Owner requests full-quality handheld performance and Windows Fast Start equivalent to Pokémon Chuyển Sinh, not a self-extracting single EXE. Source reference: votrivalley/PKMSVV tag pkmsvv-beta-3000006-f77beab9654c, docs/LAN_FAST_START_WINDOWS.md, scripts/package-fast-start.cjs and desktop fast-update/start-fast helpers. Adapted to BBTK exact native layout, signed feed, and AppData BBTK-Offline. No LAN code or private data imported.

Build 9 extends Build 8 with renderer ground batching, retained HUD markup, local diagnostics and PC Fast Start. Existing portable EXE and APK stay in the signed feed for older clients; add optional windowsFast ZIP to signed manifest, same pinned public key and strict URL/hash/size. Fast Start runs unpacked Electron via START-BBTK.cmd and current.txt, versioned directories, one extraction per update, atomic pointer switch, previous directory retained, malicious ZIP/link/traversal and corrupt hash rejection. Unmarked unpacked launch cannot apply a portable update. Fast/portable use separate updater cache but same userData, game origin, save1. No changes to Android applicationId, permanent signing key, game version, main, tags, Web or Map Sync. Fast updater uses explicit save/apply, not forced install during gameplay.

CI builds and tests native, browser tests (including full-quality pixel regression), LAN, Windows portable/real unpacked ZIP and helper, Android instrumentation and install-over9→10. Required Fast ZIP staged with EXE/APK; publisher appends all files and switches signed feed only after all jobs PASS. Owner-authorized exact build9 release push gate; no automatic publication of future unrelated pushes. Windows actual startup speed and RG Cube/RP Mini physical FPS not measured. Source/CI, not a published release until feed verified. Internal build ID9; no release tag change.


Release workflow syntax correction: first one-shot run 47681797314 failed before starting any jobs (YAML plain-scalar colon). Folded conditional, updated exact-parent/message guard, and retained all QA dependencies and signing checks. No package/feed was published by the invalid run.


## Owner-approved Build 8 release — 2026-12-07

Owner explicitly requested publication after fixes, to exercise in-app Android update from live build7. Exact fixed candidate parent: cde90543b87b1439a5ce3be853b506fad58f2c12. Release branch: integration/cloud-gameplay-036-build8-approved-20261207. Existing native workflow runs all verification, Windows, and Android jobs; metadata/publication depends on all succeeding. A one-shot push authorization is restricted to the exact branch, parent, and release commit message, leaving ordinary manual approval unchanged. Signed existing feed and permanent APK certificate are retained; public assets are only appended via the existing digest-checked publisher, never replaced. Game remains0.1.35. No main/tag/Web deployment, Map Sync changes, or private signing material. Full exact-head CI and live feed8 are pending, not claimed as passed/published. Once the public feed reads build8, owner can check in app, download, safe-save, and install over build7 without uninstalling. Physical RG Cube update still requires owner testing.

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
## Candidate delivery tooling (not activated)

The native workflow now builds and smoke-tests platforms while full gameplay QA
runs independently; signed candidate metadata is produced ONLY after all three jobs
pass. No publish step runs. The metadata job uses the existing Actions update key,
checks its public pin, and uploads an envelope as an artifact. The reviewed durable
route proposal is appending uniquely named APK/EXE assets to the EXISTING v0.1.35
release without replacing the old Web ZIP, then publishing candidate.json on the
native-updates branch. tools/publish-native-candidate.cjs defaults to a read-only
local plan, requires --publish plus an explicit approval environment for writes,
refuses asset conflicts/feed rollback, and never changes main/tags. Owner approval
for that route is still required before invoking it; updatesEnabled remains false.

## Continuation2026-12-06 — build3 candidate

The implementation below has progressed: signed update managers/UI/providers,
package policy/protocol/real Windows helper tests, native workflow and packaged
smoke tests are now present. Feed stays explicitly disabled; no permanent key
was changed, no release/tag/feed/Web publication is authorized by this checkpoint.
Lighting is now an official default-on per-character preference at the owner's
request. SDK compilation, signed APK verification and portable/emulator install-over
results are still pending until Actions completes. Historical WIP inventory below
must not be read as the current list of missing files. HANDOFF records final evidence.

# BBTK native package preparation — 2026-12-06

Owner requested an RG Cube APK, Windows package and in-app updates. Work remains
on integration/cloud-gameplay-036-20261204; game version stays 0.1.35. Do not
merge main, force-push, create/move tags or change the public Web origin.

## Approved scope and paused checkpoint

The owner explicitly approved GitHub Actions packaging and runner toolchain/runtime
downloads, keeping displayed game version 0.1.35 while increasing ONLY internal
native package build IDs. Do not ask these questions again. The owner then stopped
implementation in the PKMSVV chat to resume in the BBTK chat. This is unfinished
source, NOT an APK/EXE release. No native workflow has been enabled or run yet.

- Build the same tested offline dist into an Android Activity/WebView shell and
  isolated Electron Windows shell. No mandatory server or online gameplay.
- Android identity proposal: com.ronvotri.bbtk; Windows data directory BBTK-Offline.
  Native shells retain https://bbtk-web.pages.dev/ as their document origin while
  serving packaged files locally. Native app storage is still separate from
  Chrome: use the existing JSON export/import, never scrape browser profiles.
- Native Android diagnostics record controller KeyEvent and MotionEvent metadata,
  declared axes and raw values. Known Chrome RG Cube non-events are established;
  do not guess axes 2–7 again or call a synthetic test hardware verification.
- Keep a narrowly scoped native pad bridge; no script/file/network execution API.
  Merge only verified device-matched trigger events and preserve standard pads,
  release/disconnect/focus guards, remap drafts and save-v1 isolation.
- Full-package update design: signed immutable metadata, exact package hash/size,
  fixed app/signing identities, previous working executable backup on Windows,
  Android system installer confirmation, and explicit save-before-apply. Never
  reload a live battle to update. Incomplete downloads never replace installed apps.

The above approval covers adding/extending a native build workflow and downloading
toolchains on disposable runners. No Android SDK/browser/runtime was downloaded
locally. It does NOT authorize changing game version, creating tags or merging main.

No public feed/release upload is enabled yet. The repository currently has the
existing v0.1.35 release; do not silently create a new tag or overwrite its Web ZIP.
Select an approved durable package-delivery route before activating auto-update.
Until signing, actual package build/install and feed delivery are verified, mark
these packages as candidates, not finished auto-updating releases.

## Baseline evidence

Source checkpoint 3084d89: local npm test AND npm run test:browser both passed in
full on 2026-12-06, using already installed desktop Chrome through BBTK_BROWSER.
The browser run used the unchanged baseline dist built before source edits. These
results do NOT certify the new native source or physical Android/RG Cube behavior.
The new native-pad-input test (3 cases), existing gamepad-input tests and selected
JS syntax checks pass. Full npm/build/browser/CI must run again after completing
the WIP; do not describe baseline results as post-change acceptance.

## Files prepared; exact missing work

- native/android/: Java Activity/WebView shell (no Kotlin runtime dependency),
  packaged same-origin asset response, KeyEvent/MotionEvent raw collection and
  heartbeat, focus/disconnect clearing, JSON import picker/export SAF. It has NOT
  compiled; Android10 API compatibility and all native lifecycle paths need QA.
- src/native-pad-input.js: bounded in-memory native recorder and device-name-matched
  KeyEvent104/105 merge into buttons6/7. Analog axes are RAW DIAGNOSTICS ONLY until
  RG Cube measurement. No guessed axis mapping. Tests are synthetic, not hardware.
- src/native-shell-ui.js and Controls: native diagnostic dialog/JSON copy entry.
  Native JSON export hook and no automatic service-worker registration in shells.
  Manual native Update button routing and fullscreen behavior still need completion.
- native/desktop/: Electron45.6.1 + electron-builder26.18.0 shell/package-lock,
  sandboxed preload, same-origin packaged HTTPS handler, separate BBTK-Offline data.
  Windows runtime/binary has NOT downloaded or run locally. No EXE built.
- native/shared/update-protocol.cjs and desktop/update-client.cjs/update-apply.ps1:
  WIP signed-envelope/download/atomic replacement skeleton. NOT tested/release-ready.
  BBTKNativeUpdateSave is referenced but NOT IMPLEMENTED; UI/API integration is absent.
  Add protocol, stale/corrupt/interrupt/concurrency and real Windows helper tests.
  Review pending manager handling when a newer candidate replaces a cached ready
  candidate, preference validation and serialized writes before enabling updates.
- Android signed updater/install provider is NOT implemented. Add download/hash/
  package/version/certificate verification, private content URI and system installer,
  explicit saved safe apply, permission/offline/failure handling and install-over QA.
- tools/prepare-native-packages.cjs: whitelist flat dist resources and credits,
  exclude stale controller-check.html, inject platform flag, generate file manifest
  and copy public config/shared protocol. Earlier preparer test copied baseline
  payload, not rebuilt native-enabled source. Cleanly rebuild before packaging.
- docs/build-drafts/native-packages.yml is a REVIEW DRAFT, not enabled workflow.
  It references MISSING tests/native-package-policy.test.cjs and
  tools/verify-native-apk.cjs. Finish/review before moving into .github/workflows/.
  Propagate build config and secret env correctly to Gradle; add actual packaged
  PC and Android emulator/save/install checks. Do not force a green build by skipping.
- Full update publisher/feed activation/durable delivery is NOT implemented.
  Existing release v0.1.35 has the original Web ZIP. A possible no-new-tag route is
  appending uniquely named native candidate assets to that existing tag, preserving
  every old asset; review this explicitly before using. No upload/feed was performed.

## Permanent identities already created — do not regenerate

native/channel.json contains PUBLIC pins only. Internal build2, product BBTK-NATIVE,
channel candidate, Android appId com.ronvotri.bbtk, certificate SHA256
fb2f7fc442a7670cf549eb018572878abc43c274cd742ae0ff8af227939a0695.
The independent update verification key is also permanent. Five BBTK_* Actions
Secrets were successfully enrolled in ronvotri/BBTK (four APK signer values plus
BBTK_UPDATE_SIGNING_KEY). They are distinct from PKMSVV; no PKMSVV source/art/key
was imported. Local private backup is in the protected sibling directory
../.bbtk-native-signing/ OUTSIDE Git, restricted to owner/SYSTEM. Never print/read
its values into chat/logs or commit it. Cloud builds use Actions Secrets directly.
Do not run bootstrap-native-identities.py again on a fresh directory to replace
these pins. No signed APK exists yet; actual certificate must still be checked.

Do not publish this WIP to the live Web or enable the proposed native feed. Keep
save schema1/key pokebbtk-standalone-v001, all controller/KO-first capture rules,
current sprite sizes and compact white/gray UI. Follow the original corrected
RG Cube findings in HANDOFF.md; hardware confirmation remains the owner's step.
