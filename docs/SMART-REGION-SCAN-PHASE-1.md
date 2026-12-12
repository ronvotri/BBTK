# Smart Region Import — Phase 1A / read-only scanner

Development branch from Studio 4c99e526. Owner-approved Smart Region defaults supersede the original handoff defaults: ground, objects, collision, stairs/floorchange, NPC, House/Town and quest metadata on; Pokémon/Spawn and independent Teleport off. The scanner inventories all layers, not just enabled layers. Nothing is imported yet.

## Run locally (no editor install required)

Python 3.12 with Pillow (the existing terrain-source adapter imports Pillow). Create two private JSON profile files, outside the repository, choosing the exact source and BBTK client files. Example:

```json
{
  "format": "legacy-854-rgb16",
  "dat": "client/tibia.dat",
  "spr": "client/tibia.spr",
  "otb": "data/items/items.otb",
  "xml": "data/items/items.xml"
}
```

Paths may be absolute or relative to each profile JSON file. The explicit legacy-854-rgb16 adapter follows the existing Studio 854 DAT item layout, 16-bit sprite index, RGB SPR runs and OTB server/client mappings. It is not a general OT format detector. Do not declare another format compatible without evidence.

```powershell
python tools/smart-region-scan.py --map E:/OtherOT/data/world/poke.otbm --source-profile E:/OtherOT/source-profile.json --target-profile E:/BBTK-Map-Studio/target-profile.json --rect 100 200 140 240 --floors 5 6 7
```

Rectangle bounds inclusive; arbitrary explicit floors 0..15 with the same X/Y; maximum one million possible selected cells. The command prints JSON to stdout and exits nonzero on input errors. Redirect output only to a report file outside both original and editable map/catalogue directories. No map or catalogue files are written.

## Evidence and limits

- Reuses the existing OTBM normalizer and safe sidecar resolution. Counts actual tiles and nested item dependencies. Identifies opaque selected items, text/description presence, explicit teleport links, AID/UID, actors, partial houses, exits and linked towns. No player ownership fields or script execution.
- SHA256 provenance of map, referenced sidecars and all four explicitly selected catalogue inputs, checked for changes during analysis.
- Candidate matching uses all item frames, layers/patterns, decoded RGBA sprite hashes, raw DAT attributes, OTB group/full flags and properties except numeric identity, and normalized item XML. Same server ID is not sufficient. Exact and equivalent statuses are provisional; external Lua, runtime behavior and dependent IDs still need review. Missing/corrupt referenced sprites are unresolved, not silently blank.
- Only legacy item format supported. Complex/unknown XML, missing sidecars, unsupported attributes and invalid data fail closed or are reported. No outfit/NPC assets or Lua/quest equivalence established. Scan does not validate actual destination walkability, overlap or floorchange paths. No catalogue extension or DAT/SPR writer. No UI or clipboard implementation yet.
- No import is authorized: every report has readyToImport=false. Do not use this report to bypass world-v3 validation or apply IDs directly.

## Acceptance checkpoints

Phase 1A: scanner + profile reader + synthetic unit tests + focused Windows/Ubuntu CI.
Phase 1B: DME source window and custom-floor selection UI, link CLI report, private profile format validation.
Phase 2: same-profile copy/paste transaction on disposable map; no overwrite by default.
Phase 3+: verified cross-profile remap, safe asset extension, metadata policies, library and runtime QA.

Run:
```
python -m pip install Pillow
python -m unittest discover -s tests -p smart_region_test.py
```

Do not publish or modify Build 30, original maps, Working-World, feeds or signing. CI status must be verified for the exact commit; this document does not claim PASS.

## Bounded source preview (Phase 1C)

Use the same CLI with `--preview`, a single Z and at most 64 × 64 cells; no target profile required. Example: `python -B tools/smart-region-scan.py --preview --map source.otbm --source-profile source.json --rect 100 200 147 247 --floors 7`. Output is a read-only JSON envelope containing a 16-pixel-per-tile PNG, floor bounds, town anchors and unresolved item diagnostics. Native source item sprite pixels are used; the preview is approximate (first frame, basic coordinate patterns, no actor art, subtype variants, elevation, lighting or native renderer parity). Pink marks unresolved/opaque anchors. No map or asset writes. Run actual region analysis afterward; preview is not import authorization. Real private-profile QA remains required.

## Phase 2A — Smart Copy package

`python -B tools/smart-region-scan.py --package --map source.otbm --source-profile source.json --rect 100 200 147 247 --floors 5 6 7` prints an inert compact JSON envelope (max 12 MiB). No target is necessary and no file is written by the tool. Save stdout explicitly only to a private scratch folder outside maps/catalogues. `python -B tools/smart-region-scan.py --verify-package region.json` checks checksum, bounds, item tree and dependency accounting, not authenticity or permission. Selected tile stacks and byte-preserved attributes are relative to the chosen start X/Y/Z; skipped floors stay skipped. Pending metadata uses absolute source coordinates. Default policy excludes Pokémon actor records and independent teleport activation; source teleport attributes remain inert evidence. NPC/House/Town/Quest remain pending. Missing art is reported; opaque selected tiles/items block the package instead of disappearing. No raw sprite assets, server scripts, account databases, owner fields or new IDs are bundled. Source profile and map/sidecar hashes identify dependencies, not licenses. Future paste planning must revalidate target, rights, assets, metadata, destination collision, external links, UID/AID and transaction gates. Every package and verification result is readyToImport=false.

## Phase 2B — Smart Paste Preview (read-only planner)

`python -B tools/smart-region-scan.py --plan-paste region.json --map source.otbm --source-profile source.json --target-map target.otbm --target-profile target.json --anchor 300 400 3` rebuilds the inert package from the actual source and rejects stale/rehashed content. Anchor is the top selected Z. Relative offsets and skipped floors are retained. It checks the destination footprint, exact existing tile/actor/anchor overlaps, conservative spawn envelopes, global source UID/AID/House/Town ID collision evidence, opaque target records and fresh candidate asset matches. Existing tiles in holes are counted separately and not proposed for modification. Source/target map, sidecar and catalogue hashes are checked around reads. Internal explicit teleport links get a proposed translated coordinate only, external links remain unresolved and all activation stays disabled. Every report is BLOCKED / readyToImport=false: no write path, actual walkability/floorchange certification, asset allocation, rights approval or metadata adapter. Details are capped at 256 samples per category, with complete counts. Plan checksum is integrity evidence, not permission. Use a disposable target and recheck actual editor/runtime later. No change to active maps, builds or release feeds.

## Phase 2C — disposable same-profile geometry transaction

This is deliberately narrower than Smart Region default policy. It does NOT write Working-World, edit an open editor, or activate a game. First prepare a package and a fresh plan against a separate saved target. Choose an existing scratch directory outside both maps, profiles and the repository. Then use:

```powershell
python -B tools/smart-region-scan.py --stage-geometry region.json --map source.otbm --source-profile source.json --target-map target.otbm --target-profile target.json --anchor 300 400 3 --scratch-root E:/RegionScratch --expected-plan-sha PLAN_SHA256 --confirm-geometry-only
```

Only explicitly approved disposable geometry with identical catalogue bytes, matching legacy map/OTB header, one ground per tile, no attributed/nested items or flagged/house tiles, no selected pending metadata, no unresolved dependencies or target conflicts. No new IDs, sprites, teleports, quest/NPC/house/town import, no overlap/overwrite. Source-rights flag is an operator attestation, not license verification. Native static art and walkability/floorchange/runtime checks still required. Plan always remains BLOCKED for live paste; the scratch transaction is a separate limited test path. Preserves every pre-existing target byte except inserted tile-area nodes; independently verifies full normalized inventory = baseline plus exact new tiles. Sidecars are copied unchanged. All output is staged and published as a new random transaction directory with backup/, candidate/, transaction.json after validation; failures clean the staging directory. Source/target/catalogues are unchanged. Existing output is never overwritten. Restore with `python -B tools/smart-region-scan.py --restore-geometry E:/RegionScratch/region-ID --scratch-root E:/RegionScratch`; creates a new verified restored/ copy without deleting candidate or changing original. Not live editor Undo/Redo or a production rollback. No active game/build/feed changes. Fixture CI must pass; native real-map loading and Local Build Test remain pending.

Rollback verifies recorded file hashes and confined relative paths before parsing the backup or candidate; changed/missing files stop without producing output. First transaction CI detected an error-message mismatch on a deliberately corrupted backup; the follow-up adds hash-first rejection and missing-sidecar coverage.

## Phase 3A — reuse existing equivalent static assets across profiles

The disposable staging CLI now accepts an additional explicit `--allow-equivalent-remap` flag with `--stage-geometry` and `--confirm-geometry-only`. Default same-profile restriction remains unchanged. Both profiles must use the supported explicit legacy 854 layout and matching legacy map/OTB header version. Fresh comparison of ALL selected dependencies (not the preview's capped samples) must find a single target item per source ID, with exact fingerprint of decoded frames, axes, OTB and DAT metadata and XML. Multiple candidates or collapsing two different source IDs into one target ID are rejected. A conservative allowlist further restricts cross-profile items to simple static geometry with explicit static XML; unknown properties, floorchange/useable/quest/action behavior and ID-bearing XML are refused even when fingerprints match. Existing destination IDs are never overwritten; all pre-existing map bytes, profile files and sidecars remain unchanged. Only new candidate tile stacks use target server IDs. Full source/target server/client/sprite mapping and hash are stored in transaction.json. No sprite copying, new IDs, catalogue edits, active-map writes or runtime activation. Synthetic tests cover source ID collision with unrelated target item, shifted client/sprite IDs, skipped floors, stable repeat mapping, rollback, collision mismatch, ambiguity and identical but ID-bearing XML. Candidate requires native/private profile and gameplay QA before any use. Asset creation for genuinely missing assets is a separate future stage.

## Phase 3B — append-only static asset sync candidate

New CLI `tools/smart-region-assets.py` accepts `--plan` with `--package region.json --map source.otbm --source-profile source.json --target-map target.otbm --target-profile target.json`. Planning is read-only, rebuilds the package, checks both legacy headers and catalogue signatures, validates the selected static geometry and existing target item references, finds unique equivalent items and computes proposed appended IDs. With the same arguments replace `--plan` by `--stage --scratch-root E:/RegionScratch --expected-plan-sha PLAN_SHA256 --confirm-asset-sync` to explicitly authorize a disposable candidate only. Existing source/target maps and profile files never change. IDs are appended above the parsed target OTB/XML/map references; existing IDs and DAT non-item bytes are preserved. SPR payload stays verbatim; its index offsets are adjusted only for new index slots; matching pixel hashes reuse existing sprites including valid unused slots. OTB and UTF-8 XML old bytes are preserved. Output is a new isolated assets-ID/ directory containing backup/, candidate/ (each has four catalogue files plus local profile.json), and asset-transaction.json. Reopens candidate and verifies all original item/DAT/XML records, original sprite positions/hashes and every new fingerprint. Limits: at most 512 new items and 4096 new sprites, strict static allowlist, no ambiguous matches, no unknown OTB sprite-hash properties for new items, no external script/runtime ID reservation knowledge. Replanning against the candidate reuses its IDs. No map is written by asset sync. An independent disposable geometry transaction can use the candidate profile, but neither is a native editor/runtime build or publish approval. Actual private profile format, native loading, asset registry/export and runtime compatibility must be checked before any installation. CI on exact commit required.

## Phase 4A — House, Town, NPC metadata planning

Use `python -B tools/smart-region-scan.py --plan-metadata region.json --map source.otbm --source-profile source.json --target-map target.otbm --target-profile target.json --anchor 300 400 3`. The planner rebuilds the actual package and paste plan, reads complete source/target house/town inventories, reserves existing IDs globally including orphan house tiles and XML-only definitions, preserves unused source IDs or deterministically allocates above existing IDs on collision. Translates selected house entry, temple and door coordinates with the same X/Y/Z offset. Partial houses, unsupported town payloads, duplicate town names, missing/external anchors, zero/duplicate HouseDoorId within a house, nested doors and conflicting tiles/actors are flagged. Source house metadata retains only name, town ID, rent and entry; no owners/account fields copied. NPC placement remains pending, with service name hints for Mark, Nurse Joy and Heather from existing BBTK service code; name matching does not verify templates, sprites or runtime behavior. Pokémon actor records excluded, teleport/quest/waypoint metadata remains pending. Report is BLOCKED / readyToImport=false, with package/paste plan hashes and metadataPlanSha256. No map, sidecar, catalogue, source script or runtime writes. This is preparation for the metadata transaction adapter; no actual House/Town/NPC import yet. Actual target runtime ID reservations and native/editor QA remain necessary.

## Phase 4B — disposable House/Town transaction

After `--plan-metadata`, use `--stage-house-town region.json --map source.otbm --source-profile source.json --target-map target.otbm --target-profile target.json --anchor 300 400 3 --scratch-root E:/RegionMapScratch --expected-metadata-sha METADATA_SHA --confirm-house-town-only`. Explicit scope: same-profile only, whole selected houses and towns, one existing target Towns container and UTF-8 target house XML with explicit closing root. No occupied tiles or unresolved dependencies. Appends house tile nodes, preserves the one-byte HouseDoorId from verified metadata evidence and writes translated Town/temple, house entry/rent/name/ID links. Reserves target Town IDs even from orphan house references. Existing target OTBM bytes and house XML bytes are preserved except new insertions; source owner/account fields never transferred. Source NPC placements are recorded only in pendingNpc on the receipt; existing target spawn sidecar stays byte-identical. Quest/teleport/waypoint/unknown metadata blocks staging; no flagged/nested item import, no cross-profile door behavior, no runtime activation. Verifies full map inventory plus intended tile/town records, house XML and input hashes. Uses the existing disposable transaction manifest/backup format, so --restore-geometry creates a separate restored copy of original map and sidecars. No active map writes. This mode is CLI-only until later editor integration; native load, door access, town services and runtime QA required.

## Owner-approved defaults — 2026-12-12

Smart Region defaults now request ground/objects/collision/floorchange, Protection Zone, compatible Arena Zone, NPC and quest metadata. House/Town, Pokémon spawns and explicit teleports are OFF by default. House/Town staging remains an advanced, separately confirmed CLI option. Protection/Arena are requests for later verified adapters, not implemented zone writers: existing strict transaction gates stay unchanged and flagged tiles must not be silently stripped. The existing game exporter represents the protection bit; Arena/PvP semantics need independent runtime support. Other off-by-default metadata is retained as inert source evidence, never automatically activated. Quest/AID/UID evidence is ON for reference only; it does not authorize binding a source ID or executing Lua. No new source scripts are bundled. Old Smart Copy packages with the previous exact policy must be regenerated before planning or staging; no silent migration of their intended layers. This change does not modify an active map, catalogue, save, release or live runtime.

Next priority: Quest Reference Manager, safe-zone adapter and local NPC template verification, ahead of further House/Town development. Quest Reference Manager should retain original IDs, source/translated location, script/quest registration evidence and conditions/rewards as inspectable reference, with explicit collision/reservation checks. Never treat missing evidence as an invented objective or import foreign handlers. The actual quest-authoring workflow is described in docs/QUESTS.md.

## Phase 5A — Quest Reference Manager engine

Use `--quest-reference region.json --map source.otbm --source-profile source.json --target-map target.otbm --target-profile target.json --anchor 300 400 3`, optionally with `--source-root E:/OriginalOT --target-root E:/OriginalBBTK`. Roots are explicit local read-only directories, not a repository upload. Rebuild package and paste plan, scan complete source/target map item trees (including nested objects and out-of-region duplicates), retain stable reference IDs, source/translated coordinates, AID/UID and actual collision counts with bounded samples. Report flags existing supported one-time BBTK UID claims, duplicate source UID, occupied target UID, and AID reuse/registration review. Optional registry reads only `data/actions/actions.xml`, `data/XML/quests.xml` and safe matched relative Lua files under `data/actions/scripts`; no Lua execution, copying, raw script output or arbitrary filesystem traversal. Exact/range selectors are evidence, not engine dispatch precedence. Literal storage call matches are lexical hints (comments or dynamic logic can mislead); journal descriptions are linked as lexical or numeric-only evidence, not proven quest logic. Conditions and rewards remain null until reviewed. Absent/unsupported registries and opaque objects flag incomplete coverage. All reports are deterministic, hashed, read-only, readyToImport=false, bounded to 12 MiB. Existing strict transaction gates remain unchanged. The native reference viewer, persistent library, explicit ID assignment and Quest Builder runtime are separate future work.
