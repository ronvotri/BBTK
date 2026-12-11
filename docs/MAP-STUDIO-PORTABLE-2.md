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

## Tested-byte promotion — 2026-12-11

Production now reuses the successful exact-SHA/branch/workflow push-preview artifact, validates its GitHub ZIP SHA256, safely extracts it and performs a last production ancestry guard before Cloudflare deployment. Explicit confirmation and expectedCommit remain mandatory; Git main/native feeds are unchanged. A newer unrelated production release blocks promotion instead of downgrading it. The preview runs a clean final production build after all checks. Live predecessor verification compared27 served files at both Build28 canonical deployment and the production alias (54 matching hashes); _headers is server configuration, not a served file.

Local edited-map candidate92f2b962 passed all93 browser commands, npm logic and production build; local runtime activated. Eight extra audio/touch/travel/LAN commands passed in an independent copy, leaving the frozen artifact intact. Direct isolated final-artifact proof confirms two Chansey65-75, two Clefable100-second respawns, 86 source NPCs (8 Heather/6 Mark), removed empty Aerodactyl and retained original Aerodactyl/save1. This does not certify physical devices. Online final CI/deployment is still pending.

## Reproducible sprite dependency correction — 2026-12-11

CI48607400892/48607520498 rejected the Shiny manifest as designed. The runner installed Pillow13.0.0 while local source audit used12.3.0; PNG re-encoding changed the byte-level audit and payload despite the same upstream commit. Do not rebind the certificate to a different generated pack or drop assertions. This integration freezes the exact locally source-audited full151 pack (four public files under assets/shiny-pmd, about14MB), with credits and complete cell/action/source hash report. CI loads it through the existing full151 validator against exact normal data and source pins instead of re-encoding PNGs. No image pixels, quality, timing or original sprite archives are edited. Future intentional art changes require a new audited pack and map certificate. This also avoids repeated sparse-source downloads during ordinary map publication. The failed preview must not be promoted.

## Map Studio continuation — 2026-12-11 (Build28 integration)

Active branch: `integration/studio-build28-map-20261211`, based on the approved Build28 release `62f5fcf5cec4efe698b68c6180706d7b1023c174`. Do not publish the superseded Build18 Studio preview. Run48603449836 was deliberately cancelled before deployment after detecting the newer live gameplay. Git main remains unchanged.

The current full edited-map candidate is `E:/BBTK-Map-Studio/Builds/build-test-92f2b962efea43bbabbe5c3ada589cee`. Source export/reconciliation and npm logic passed; the full93 browser command suite is still running at this checkpoint. Publication remains pending until exact successful CI and live verification are recorded. No native packages/feed are changed by this map batch.

Retain full151 PMD Shiny assets (SpriteCollab4492902b), original Build28 owner tool PNGs, weather/audio/UI/quests, and all17 approved music tracks. `prepare-studio-assets` restores exact approved music from successful Build28 run48558322242 with pinned member hashes and validates full PMD assets. It requires actions:read. Windows/Linux gzip metadata is canonicalized without changing decoded pixels. Music validation requires its exact source audit; do not substitute or re-encode tracks. Local generated assets remain ignored.

Authored Mark moved one tile from1170,727,7 to1169,727,7. Market identity now resolves a unique nearby original city anchor on the same floor (max8), retaining badge-gated stock and field-tool quests. Exact legacy placement, ambiguous/far/cross-floor guards remain. New regression covers these cases. Local GitHub HTTP now uses Windows trusted TLS via PowerShell, credentials on stdin only; no certificate verification bypass.

Original maps/source remain untouched. Only source-backed actors/level/radius/timer and existing-art bare-ground additions are supported; broader terrain/item/UID/teleport/quest editing is still blocked. See MAP-STUDIO-PORTABLE-2.md for actor and portable provenance. Do not claim physical RG Cube or DME private-client GPU QA from headless browser tests.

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

