# BBTK Map Studio Portable 2.0 — checkpoint 2026-12-09

## Actual installation and ownership

Active root: `E:/BBTK-Map-Studio`. Open `BBTK-Map-Studio.cmd` for the Vietnamese menu:
1. Editor; 2. Update Local (backup/analyze/export/reconcile/full tests/activate); 3. Update Online (ensure matching build/push/CI/preview/manual PHAT HANH confirmation).
The Cloud-renamed `02-Cap-Nhat-Game-Local.cmd` semantics are preserved. The prior launcher bytes are backed up, not replaced with the old open-only workflow. Compatibility launchers delegate to the same source.

Configuration uses relative paths. Source repositories stay in Source/BBTK and Source/DewralMapEditor. The editable server/XML source is **Source/Server-Editable**, an exact 1145-file verified copy plus an explicit editable marker. Original-Source and the original D: and E: map/editor installations are retained read-only. No account database/signing material is copied into the portable setup or map preview. Private client assets remain local.

The tested new editor is 27ce9b818d3ad14acf159348bd6d33a6d9f2e69e. Windows CI 48213306338 PASS 15/15, artifact16241334205 SHA256416a1db91d6d738957155c0466254455a4ff783cdf594fbba30acc6c636640fb. It is installed separately at Editor/Versions/27ce9b8. Previous editor/profile/map are retained. User catalog/profile copies were hash-checked; corresponding source and licenses remain in Packages. No foreground/private-client GPU test is claimed.

## Actual map and source repairs

The first missing-registration failure had already been manually repaired in the source copy by Cloud. Chansey65–75 exists as exact source level XML. The remaining blockers were conservative copy-only actor policy, authored Heather placements and Aerodactyl1428,666,1 on an empty tile. Owner explicitly authorized removing only that spawn. Backup20261209T020301Z-2ce8c460c730 and Maintenance/remove-authorized-aerodactyl.json preserve before/after proof; original OTBM is not edited. Original Aerodactyl110–120 at1437,679,8 remains.

Policy `studio-actors-v2` validates exact registered source XML; auto-generates only unambiguous level-only copies of an existing source level template; backs up before source writes; registers only exact unambiguous XML; refuses duplicate/unsafe/malformed/new-species or changed-stat assumptions. Every source resource hash is bound to the successful receipt and checked before activation/publication/promotion. An explicitly marked editable source is required; original sources cannot receive automatic repairs.

Actor templates retain unknown metadata guards. Existing supported species can be added/removed/moved with explicit level/timer/radius. Source NPC templates can be placed/removed/moved. Exported level metadata is independently checked again against source definitions during reconciliation; runtime clones only known compiled prototypes. Source type/art/flags/health/loot remain intact. This is not a new custom-species/stat or native scheduler engine implementation. Parent-radius roaming and explicit respawn are offline adapters, not a claim to recovered native engine behavior.

Map NPCs take priority. Source Heather is not duplicated; Mark is not converted on authored maps. Nearby same-floor Heather is supported without a fabricated staircase. Reserved Oak/Delia/Mark IDs select one actual placed NPC and never move it or collapse other towns. Restored/campaign NPC fallbacks respect map authority while retaining adapters for source-absent quest givers. New unsupported NPC handlers stay blocked.

## Branch audit and gameplay preservation

Do not deploy feature/map-sync-pipeline alone as gameplay: its base predates Build18. Current integration branch is integration/studio-portable-v2-20261209, merging source-checked Map Studio, verified integration/map-build18-20261209 at5f345945 and feature/safari-ditto-20261209 at3afffa04. Build18 generic logic/browser CI48147194092 PASS; its separate native candidate CI48147183556 FAIL is explicitly not package certification. Safari generic CI48154819439 and placement audit48154804909 PASS. Build19 fbdafbee had a running CI at intake and is not silently substituted for approved gameplay.

Pinned Shiny art is prepared from PMDCollab/SpriteCollab4492902b5df3232a4be51b1f1bfef91a422e2361; the exact existing decoded pin bb07cca818a0f71a7c3592da4f350ada1a8162eb2945cbcdf01526d3fd6e6073 is preserved. Isolated builds copy only validated generated art+credits; CI regenerates/checks the same pin. No fallback to ordinary sprites.

Original runtime geometry is read from immutable local Git object5f9f184b266e9a07d74d17197b1b36efc252cc77, not whichever new map is currently at HEAD. After a map is approved its public snapshot must advance this gameplay integration branch, so later Web/native builds cannot default to old map packs. Preserve full local Git history when moving the Studio.

## Verification and remaining checks

95 Python checks currently PASS locally. Native Editor PASS15/15 as above. A Windows runner exposed canonical long-path vs RUNNER~1 fixture comparisons; expected paths now resolve canonically, without weakening data checks. Earlier CI48215132222 FAIL remains failed evidence.

Disposable production-browser check confirmed Chansey at1043,728,7 and1085,660,7 rolls65–75; Clefable at1355,872,2 and1364,844,2 has60–70 and actual KO respawn100s; removed Aerodactyl does not return; original Aerodactyl remains;86 manual NPCs,8 Heather and6 Mark remain at their source coordinates; save schema1 and all existing party fields survive reload. Maintenance/current-map-gameplay-proof.json and chansey-edited-map.png. Isolated synthetic save only, never the owner's browser profile.

Build candidates01–03 are NOT PASS delivery: old fixed-NPC assertions and generated-Heather-ID fixtures were uncovered. Existing original-map assertions remain for legacy policy; authored-map checks bind exact certificate counts and preserve every manual NPC coordinate/script. Browser commerce now resolves the actual building's buyer, retaining transaction/route assertions. The save-recovery browser fixture now supplies its own numeric tileAt interface instead of leaking a closure from a different world. No map receipt or frozen artifact is rewritten to force a pass.

Current full build/CI/publication results must be recorded after completion; do not claim release from a progress log.

## Portable behavior and limits

- Exclusive OS build lock blocks duplicate CLI/Editor writers; a crash releases the OS lock.
- Relative configuration resolves from the launcher directory. Python/Pillow/Node/Git checks are provided; no tokens are stored or copied. GitHub sign-in uses the destination machine's credential manager.
- Copied runtime ownership is rebound only after owner/state and active/previous artifact checks; pending transactions, links and modified files block. Original marker is retained. Save/artifact bytes are not rewritten.
- Existing C: junction/file URL is retained when it still resolves to the same game. A different machine/browser needs the player's exported save1 JSON; a map is not a player save.
- Logs go to Logs; each build emits Vietnamese BAO-CAO-MAP.txt plus full changes.json. Reports distinguish added/removed placements rather than guessing ambiguous movement identity.
- Broader existing-terrain/item/UID/teleport/quest edits and new art/species/NPC handlers still need a reviewed import policy. The current actual map's two empty added tile records are supported. Do not advertise complete arbitrary terrain/quest editing or full native scheduling parity.
- Native APK/PC/PC Fast identities, updater/signing/feed are preserved. This map workflow updates Web after QA/confirmation; it does not silently rebuild/publish native binaries or change release version0.1.35, tags or Git main.
