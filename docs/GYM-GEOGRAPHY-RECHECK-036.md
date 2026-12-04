# Original-folder Gym and geography recheck — 2026-12-03

The owner reports a complete Gym set and Champion in their server, and explicitly
identifies both Safari and the Fighting Tower as Fuchsia content. Treat those as
owner evidence. The four-entry Web registry is not proof of the complete server
history, and the supplied Kanto diagram is a topology reference, not an exact
tile-coordinate conversion.

## Evidence from the available local revision

`python tools/audit-local-gym.py <original-folder> --output <report.json>` reads
only explicit gameplay files. It does not execute Lua, read account databases or
change source files. The checked report is
`generated/local-gym-evidence-036.json`, with source hashes and native placements.

| Leader in this revision | Earned item | Unreceived item | Source spawn X/Y/Z |
| --- | --- | --- | --- |
| Brock | 13504 | 13508 | 1063/888/5 |
| Koga | 13505 | 13509 | 1173/852/7 |
| Lt. Surge | 13506 | 13510 | 939/855/7 |
| Erika | 13507 | 13511 | 1241/637/6 |

The death handler transforms `before` into `after`; login creates the four
unreceived items inside bag13093. Thus these eight IDs are four state pairs,
not eight earned badges. Native sprite17913–17920 independently shows four
colored/gray pairs. Other server IDs aliasing these same sprite slots do not
establish additional badge designs or reward handlers. The local NPC XML and
spawn registry agree with those four leaders. This finding is limited to the
folder revision fingerprinted in the report, not a correction of the owner's
recollection of a different/full server revision.

The source-rules exporter now discovers badges from `local gym_badge` in the
actual death handler, instead of hardcoding the four exported entries. It fails
on an unparsed reward row rather than silently discarding a new source entry.
The resulting current badge list/art and collision patches are unchanged.

## Champion is separate evidence

- `data/XML/quests.xml` declares Elite Four/storage51000, with four mission
  storages50004/50007/50008/50013. These are quest chains, not additional Gym
  badge awards.
- Shirye is actually registered with `champion booster.lua` and placed at
  1219/686/1. Its Champion conversions are separate from a League final battle.
- Helix is registered with `helix.lua` at1057/369/12. Its dialogue and helper
  references need to be distinguished from a fully verified League battle.
- Ultimate Champion is a move name; Gardestrike Champion is a costume title.
  Neither establishes an additional Gym badge.

## Geography remains under reconciliation

The source Safari NPC is Craven at976/759/7. The script entrance is975/756/7,
and the `/gto saffari` landmark is976/769/7. The nearby OTBM town anchor is
City3 at978/800/7. Keep the owner's Fuchsia association; do not assign all other
Kanto city names by nearest-neighbor guessing or move the Tower without its
actual placement evidence.

The current Web Athena/tower coordinates are documented offline adapters. They
are not certified original Tower placements. An overview rendered from the
available OTBM was shown to the owner for source-revision confirmation; that
confirmation is still pending. No town, NPC, teleport, reward, or outfit gate
was relocated or expanded in this recheck.

No main merge, release/version change or deployment is authorized by this audit.
