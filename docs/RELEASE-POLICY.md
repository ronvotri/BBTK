# BBTK — Permanent release policy
Owner decision: 2026-12-09, Asia/Ho_Chi_Minh. Applies to every future BBTK release. This policy supersedes earlier release-only notes that require successful production Web deployment before native publication. It does not waive any platform's QA, signature, or save-safety gates.

## 1. One build identity and one download per platform
- Preserve the same approved source snapshot and gameplay payload across Web and native packages for a given build. Increase the internal build number monotonically; do not reuse a published build identity for different bytes. Version label 0.1.35 stays unless owner approves a new version.
- Android: one canonical signed APK `BBTK-RGCube-b<build>-<commit12>.apk` for supported Android/handheld devices. Keep application ID, signing certificate, save, and fullscreen/controller behavior. No separate duplicate Android APK aliases.
- PC: one canonical Fast ZIP `BBTK-PC-b<build>-<commit12>.zip` with root BBTK.exe. No additional self-extracting EXE or separate Fast option. Preserve launcher and shared save.
- Web: https://bbtk-web.pages.dev . The stable public download landing page is https://github.com/ronvotri/BBTK/releases/tag/v0.1.35 . Provide exact verified direct APK/ZIP URLs for each published build. Never overwrite or delete immutable signed release assets, or point people to an unverified URL.

## 2. Parallel build, independent release
- When the owner requests "build all", prepare one tested Web payload, then package PC and Android in parallel from those exact bytes. Build/QA failures are platform-specific. A production Web deploy failure must never block an otherwise fully tested native release. A native build failure must not prevent a verified Web deployment.
- A passed individual platform may be offered as a verified manual download even if another platform has a blocker. PC and Android currently share one signed schema2 manifest (both packages required); activate that shared feed atomically only when both exact package identities, signatures, upgrade tests and actual public downloads are verified. Do not invent missing metadata, advertise an unverified build or split the existing feed/schema without a separately tested, owner-approved migration.
- Reuse immutable artifacts and evidence from successful jobs when retrying publication. Check exact run/commit, artifact digests and source diffs. Retry only the failed gate or affected packaging; do not rerun unrelated gameplay QA unless relevant input/code changed.
- Keep production Web reconciliation, existing-deploy checks and live byte verification. If an unfamiliar deployment is found, report Web blocked and reconcile separately; never overwrite another developer's map or unrecognized deployment just to make a release green.

## 3. Convenient auto-update is mandatory
- The canonical native update channel is signed schema2 at https://raw.githubusercontent.com/ronvotri/BBTK/native-updates/candidate-pc.json . Preserve permanent public key, Android certificate, application identity, origin, and strict URL/size/SHA256/signature and anti-rollback checks.
- A release is not "auto-update complete" until its public APK and ZIP are downloadable, bytes and SHA256 match the manifest, the raw public feed resolves, verifies against the permanent signer and advertises the actual published internal build. Verify update discovery against a lower installed build, with real install-over/save and PC launcher QA; distinguish protocol/emulator tests from owner hardware tests.
- Automatically check/download when auto-update is enabled. Install/apply only with Android system confirmation or the existing safe PC apply flow; save first. Preserve user settings and never uninstall, clear storage, force reload mid-combat, or reset saves.
- Legacy schema1 users need exactly one manual migration to the canonical signed schema2 APK/ZIP. The old feed and old assets stay intact; never fake a legacy EXE entry or distribute a duplicate player package to hide the migration. Explain this once in the release notice. All subsequent compatible schema2 builds must support the ordinary in-app updater, not require repeated manual APK/ZIP downloads.
- Future publishers must validate the actual current signed schema2 predecessor and monotonic build rather than assuming Build17 is always the last public build. Use the real previously released package as the upgrade-test fixture; preserve legacy evidence as migration coverage. Do not retain one-off hardcoded build allowlists as a permanent release design.

## 4. Release evidence and status
Report distinct statuses: Web QA, Web production, PC QA/public URL, Android QA/public URL, and signed auto-update feed. Only say a platform is published after actual verified delivery. If Web and native versions differ, state that explicitly. Record source commit, internal build, CI run, package digest, previous upgrade fixture, and feed status. No optional copyrighted cry payloads, donations, private signing material, or unapproved map changes.

## Build 21 reference
- Native release completed in CI 48290898445; raw signed schema2 Build21 feed and public APK/ZIP verified. Package commit d1994ec13a1c0b96febfbaaeda7e713bab8d48e7; Android SHA256 b873ead36513d51cdfe747a95a547778abfcb3d12fa266a14e6b604c3ffcdb41; PC SHA256 72a924ba559724a860a4d8d6d22a3055f800e3b102e9e75820c0b5295d2b76e6.
- Production Web remains separately blocked: canonical deployment 6896a7bf.bbtk-web.pages.dev did not match approved Build17 or Build21 entry bytes. This is not a claim that map changes occurred; do not overwrite until reconciled.

## Build 23 release authorization
Owner approved all platforms and auto-update. Code-only incremental build reuses immutable tested Build22 assets; update tests start from actual released Build22. Production remains guarded; if unknown canonical deployment persists, a verified separate test preview may be offered, not as the stable Web release. Preview local saves are separate; export/import JSON if needed. No change to the canonical native channel or release tag.

## Build 24 map reconciliation
The previously unknown canonical Web deployment was traced to explicitly approved Map Studio promotion 48205676035, deployment 6896a7bf, commit bb90e179bd2af62b87d55ec970293b334ead9320. Production has map hash 17b17f86c86f56de1af2563bc78a393e3cb66d1db8dbb32fc6760b0a3e2fe6b6; Build23 had e5a6fdef2ec33378dcc6eb24c2a88ccb7fe69282c0c49a06717518833f7ac60e. Do not mutate public Build23. Reconcile the exact already-approved map with current gameplay in Build24, preserve the original certificate and validate the rebinding and all platforms. Do not edit Map Studio source or merge main. Production preflight checks all exact previous approved bytes and identical world pack before deployment; fail closed if a new deployment appears.

## Build 25 Web audio recovery
Owner reported missing Web sound after Build24. Keep exact Build24 map and audio assets; fix trusted activation (touch release/click/keyboard), bounded stalled resume and subsequent retry, without overriding mute or save settings. Real-browser HTTP/production PCM tests are required in addition to prior audio regressions. New internal identity 25; use actual signed Build24 predecessor and the verified live Build24 deployment for production preflight.

## Build 26 output recovery
Owner reports no audible Web output despite enabled settings. Build25 live Chromium proved nonzero music-bus PCM, not physical device sound. Add bounded sample rate, actual master output meter, explicit graph recovery preserving preferences, compact player settings and QA-only preview controls. Verify real master output after crossfade and high-default-rate fixture. New monotonic build identity; preserve exact Build25 world and audio asset bytes. Native predecessor remains signed Build25.
