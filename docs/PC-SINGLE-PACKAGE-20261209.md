# Owner PC package policy — 2026-12-09

Only one PC download option: **BBTK-PC**, ZIP with the existing root BBTK.exe launcher, already-extracted Electron runtime in app-<build>, no self-extracting portable package as a normal new release option. Preserve shared save folder, launcher icon/UX, rollback folder, same signed auto-update and explicit safe installation.

## Exact Build19 result

Run 48232963705 at 1558e5c846ea7351de9367d64929260b5b69ac0b: Web, Windows, Android, stage-candidate all PASS. Verified stage report says 18 identical gameplay payload hashes across platforms. PC ZIP 201485289 bytes, SHA256 452bc40efe736c2aef0693e125a07029477c1dbfd599ca9c4e594907ef9100a4; APK 42730906 bytes, SHA256 21d7ad27eda7873b9ae69cfff9657781e91fa85748720d14c1712108ec5aa7c1. Actual released Build17 Fast updater and APK install-over verified. Physical hardware not tested. Original Build19 artifact and commit retained, not published.

Read-only staging workflow obtains the exact passed Windows ZIP and stage evidence from immutable run 48232963705 (artifact IDs 16251972317 and 16252139033). It copies only that ZIP to BBTK-PC-b19-1558e5c846ea.zip, verifies unchanged bytes and SHA256, and uploads one PC ZIP artifact. No standalone EXE package is included; BBTK.exe inside ZIP remains. No rebuilding, signing or public feed write.

## Compatibility blocker and next gate

Both the released Node and Android signature validators currently require a schema1 windows EXE entry; the Node validator hard-codes the old PC-Fast ZIP filename. Old updater cannot accept a renamed ZIP or schema with the EXE removed. The canonical staging artifact is for internal testing/download preparation only, not a replacement for the signed feed.

Next implementation: versioned single-PC manifest (canonical ZIP and APK, no EXE), strict identity/bounds/signature/hash checks in both clients, build from unpacked Windows runtime without generating standalone EXE, actual ZIP root launcher boot and signed-update tests, stage parity with Web/APK. Preserve legacy schema verification and immutable old assets. For automatic migration, explicitly choose and validate a one-time compatible bridge (legacy signed feed + old required asset names only as compatibility, never a second advertised PC option), with a separate feed for migrated clients; alternative is an explicit one-time manual ZIP migration. Do not fabricate the legacy EXE entry, delete old assets, or claim old clients accept new names. No change to native-updates, public release, map, or source gameplay in this policy/staging branch. Owner's numerical Shiny balance and map integration still separate gates.
