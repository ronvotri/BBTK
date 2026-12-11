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
