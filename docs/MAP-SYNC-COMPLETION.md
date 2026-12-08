# BBTK Editor / Map Sync — completion audit, 2026-12-08

This is an implementation checklist, not a release certificate. Original source, editor and gameplay checkout remain separate. No merge, tag, version change or deployment.

| Requirement | Current evidence / boundary |
| --- | --- |
| Typed selection, sparse actor movement, clipboard and Undo | Native code f1d444e: all 15 suites PASS, run 47879348494. Includes ownership, terrain lock and actor batch regressions. |
| Search, exact multi-result selection, level families, favorites/recent | Implemented; local search QML 29 cases PASS and full native f1d444e PASS. |
| Portrait palette filter | Reversible, 478 source portrait SIDs; does not delete placed map items. Native palette suites PASS. |
| Spawn shrink / ambiguous parent protection | Existing members cannot be orphaned; explicit brush parent and stale batch rejection tested. |
| Lossless Save → complete isolated game build | Build-02 PASS: backup/export/reconcile, full logic, 84 browser commands, production build. Restored 24 files with SHA256 readback. |
| Changed monster placement | Opt-in monster-placement-v1: exact same multiset of definitions/parents/timers/radii; only X/Y within original Spawn/floor may differ. All other semantic objects remain protected. Runtime collision/catalog, bound service tiles and transition/special destinations are checked. Build-04 and final Build-05 PASS all84 browser commands, logic and production build; final99-NPC overlap/save1 regression also PASS against the exact Build-05 artifact. |
| Save compatibility | Imported-map bounded same-floor safe landing; HP and complete normalized save-v1 progression preservation tested in logic/browser. Mounted/underwater migration is not fully certified. |
| Save automatically starts a test candidate | Editor a0ed7ad: opt-in, debounced, latest saved map queued; recovery/failed Save excluded, Cancel clears queue. All15 native/QML suites PASS in run47885433701. It does not publish or activate a runtime. |
| Bare ground extension / combined edits | Ground-only Build-06 and combined Build-08 full84-command PASS; exact game81b7ba6 CI and editor88069f4 native15/15 PASS. Preserves all old tiles/collision/art, protects source-derived offline NPC search areas and pins adapter hashes. |
| General terrain/item/NPC/quest changes | NOT complete. Need additional explicit policies, overlay reconciliation and route checks. Existing unsupported edits remain BLOCKED. |
| Add/delete monsters, change levels/timers/radii | Editor can make supported edits; importing them into gameplay is NOT yet certified. Current placement policy intentionally rejects these changes. |
| Runtime use of XML radius/respawn | Metadata exported and validated, but native scheduler parity is NOT implemented. No original engine C++ spawn implementation was found locally; do not substitute editor source or invent native behavior. |
| Managed local test activation/rollback | Implemented NEW-root ownership, verified staging/version reuse, exclusive lock, journal recovery and archive checks.64 Python tests and real same-URL A→B→A browser/save1 check PASS. Fresh Build-09 and game d57a4ae full84-browser/logic/build +64 safety Windows/Ubuntu PASS. Editor14/15 identified an asynchronous test wait; corrected cf94720 rerun pending. No existing game adopted or online deployment. |
| Complete bulk hunting tools | Existing preview/confirm operations are tested. Region population/density tools and all requested workflows still require completion. |

## Testing boundaries

Full browser suites are headless desktop/mobile emulation; no new physical RG Cube/phone claim. Native CI uses the real compiled editor/QML test targets; it is separate from manually exercising the latest portable with the private BBTK client/map. The original E: shortcut stays unchanged. New Mo-BBTK-Editor-Moi.cmd/private88069f4 profile opens the Working-World copy; not auto-launched.

Build-01 failed at the global npm cache; cache isolation fixed that. Build-03 correctly refused a tracked source file changing during snapshot copy; it has no PASS receipt. Do not deliver incomplete folders or rewrite their history. Build-04 and final Build-05 use fresh immutable backups and a changed Pidgey placement; both have complete PASS receipts. Build-05 restores24 files with hash readback. The latest63ff24a browser NPC guard also passes separately on that exact artifact, without editing it.

Shared caches:49 Python checks PASS; two real offline npm installs, two browser installs with unreachable download host and actual restored-game launch PASS. Code81b7ba6 CI48073939760/48073951426 and editor88069f4 CI48069170640 PASS. Final artifacts/scope are at the top of HANDOFF.
