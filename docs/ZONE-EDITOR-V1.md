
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

## Phase 9C — disposable native Protection Zone writer

Only an exact fresh, unblocked protection add/remove review may be staged. Example: `python -B tools/zone-editor.py --stage-protection --map SAVED.otbm --rect X1 Y1 X2 Y2 --floors 5 7 --operation add --key town-square --scratch-root SEPARATE_SCRATCH --expected-review-sha REVIEW_SHA --confirm-protection-only`. Requires existing isolated scratch root, explicit confirmation, exact saved map/sidecar hashes and at least one actual change. Any blocked selected cell refuses the whole operation; nothing is silently skipped. Native payload byte splices change only bit 1 (including explicit zero/inline ground cases); inverse byte proof and full normalized map inventory verify unchanged nonselected tiles, children, metadata and sidecars. Re-review candidate confirms all selected tiles already have the desired PZ state. New `region-UUID` transaction contains backup, candidate and hashed transaction receipt; never overwrites the target or existing transaction. Restore via `python -B tools/zone-editor.py --restore-protection TRANSACTION_DIR --scratch-root ORIGINAL_SCRATCH --confirm-protection-only`, producing a separate verified restored copy. Existing generic rollback protocol is reused; tampered backup/candidate is refused. This phase is CLI only; native editor review UI remains read-only until its writer/restore bridge is added. Review reports retain the original draft-stage pending label for compatibility. Arena/no-landing stay inert; no runtime/build/public changes or native map QA claims.
