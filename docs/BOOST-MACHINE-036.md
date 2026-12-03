# Source Boost Machine state and atomic debit — candidate 0.1.36

Baseline 2f3194b4e41c05b0396e07b62f2d464706050f38 passed full [CI133](https://github.com/ronvotri/BBTK/actions/runs/47023369154), including npm test and npm run test:browser. Deploy skipped. Last verified live runtime remains 9af2062ae5fe768085ffdccdc813190e8df13031.

The exact archived data/actions/scripts/boost machine.lua SHA256 is 07ec882b10fd66dee04b276209a9390692b6a69c45f3e060f0578bfe14ab54bc. actions.xml registers itemid 8684-8686; the original onUse returns without changing anything unless item.itemid == 8686. It checks the ball slot, boostmax 50, exact Eltie storage50005 == 5 and positive stock2361, and requests +1 boost and removal of one stone. The original has broken ball.uid/undefined level expressions and an online slot/name protocol. Do not run those expressions or invent missing data. Keep the established offline party member representation and source-proven state/cost/cap.

Previously any of the three registered SIDs could upgrade. The map action now uses the live binding and ready SID8686, including when a stale/mutated caller ref supplies a different SID. The core debit must succeed before changing boost, playing effect29 or reporting success. Existing offline effect29, Gym/travel/proximity gates, health/status/identity, other members, target, cost and save1 stay unchanged. No price, source ball rules or combat balance changes. No new real-world map positions were created.

Executed exact baseline gameplay modules with a synthetic map fixture: 40 checks, 8 failed assertions before patch, 40/40 after patch. New unit test verifies original raw Lua hash, literal gates, registration and effect metadata against packed content. New mobile browser test inventories all three SIDs in D.content.mapItems and tests reachable bound actual placements; missing/inaccessible placements are explicitly reported, never fabricated. Full new HEAD CI and actual placement findings remain pending. This is not full Lua slot-engine equivalence.

Evidence: docs/generated/boost-machine-cloud-validation-036.json. Main and package remain 0.1.35; no tag, release or deployment.
