
# Zone Editor — Phase 9A (read-only)
 
Separate three distinct concepts before writing any map or runtime policy.

| Kind | Intended semantics | Current evidence |
| --- | --- | --- |
| protection | Add/remove legacy native protection zone | The existing exporter uses `flags & 1` for safe tiles. Only known bit 1 is proposed; unknown flags/attributes, house/opaque/empty/void tiles block a change. |
| arena | Explicit BBTK room/arena definition | Do not translate unknown source flag bits into live Arena/PvP. Existing protection on a tile blocks an Arena draft. No battle registration or permission to PvP. |
| no-landing | Block ending Fly at a marked destination | Planned policy only; not a blanket no-fly/no-walk barrier. Exact floors matter. Includes void as overlay evidence, not a request to create tiles. |

Run `python -B tools/zone-editor.py --scan --map SAVED.otbm --rect X1 Y1 X2 Y2 --floors 5 7`. Coordinates are inclusive, explicit sorted unique floors 0–15, legacy map extent, maximum 65,536 cells. Output uses complete row runs with actual native flag values, states, missing tiles, per-floor counts and bounded blocker samples; unknown attributes stay blocked rather than interpreted. A saved map/sidecar hash snapshot binds the report.

To review a draft, replace `--scan` with `--review protection --operation add --key town-square` (or protection remove, arena add, no-landing add). Review lists proposed actions, unchanged and blocked cells, still `activation=NONE`, `readyToActivate=false`. Overlay removal will require a persistent library of existing definitions. No automatic source script, flag, AID/UID, house, or town import. No collision/walkability proof or file writes. Scan/review output is bounded at 4 MiB. Choose a smaller rectangle if too detailed.

Next: native editor visualization and selection on saved map, explicit isolated PZ transaction with unchanged outside proof and undo; separate persistent Arena/no-landing metadata with overlap validation. Implement an independently verified Fly landing check at the actual `endTravel` path (and audit all other dismount/relocate paths, recovery and stairs), without treating ordinary walking or overflight as landing. Arena runtime must explicitly bind compatible encounter/session behavior rather than source numeric flags. Review local world and device behavior before any release.
