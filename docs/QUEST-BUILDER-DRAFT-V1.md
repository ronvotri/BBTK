
# Quest Builder — v1 draft authoring (candidate)

This is a new **read-only draft engine**, not a playable quest runtime or installed editor UI. Use the existing trusted BBTK checkout. No changes to current map, native IDs, source scripts, saves, deployment or existing quest handlers.

## Local workflow

1. Run `python -B tools/quest-builder.py --template hunt` (also catch, collect, boss). Save the JSON as a local draft; replace the example NPC names, positions, key, dialogue and objectives. The placeholders are not verified locations.
2. Run `python -B tools/quest-builder.py --catalogue` to inspect the supported base species keys and base inventory item IDs. Uses existing manifest-verified gameplay pack and tracked assets/items.json; not the entire runtime catalogue or all derived forms.
3. Run `python -B tools/quest-builder.py --validate draft.json --map E:/RegionMapScratch/poke.otbm`. The report binds draft hash and saved map/sidecar hashes. It checks exact NPC names/positions in spawn XML, anchor tile existence, matching wild placement names and explicit level evidence, boss arena bounds/entry, unknown item/species keys, prerequisites and reward limits. A valid draft is always readyToActivate=false. Source reference IDs are optional links, not verification of foreign quest semantics.

## Draft contract

Document schema bbtk-quest-drafts-v1, activation NONE, 1–32 quests. Stable namespaced key bbtk.custom.<slug>, unique objective keys, 1–16 ordered objectives, optional prerequisite keys within the same bundle with no cycles, partner level 1–100, start/turn-in NPC anchors (exact name and X/Y/Z), offer/progress/complete text. Repeat policy once only. Objective types:
- hunt: base species, count, minimum wild level, optional single-floor region.
- catch: same fields; intended credit for new eligible catches after acceptance.
- collect: item ID and quantity, all required stock to be consumed at atomic final claim; duplicate collect IDs refused.
- boss: explicit team of 1–6 known species and levels, single-floor rectangle, entry inside it, duration in seconds. The proposed encounter key derives from quest key plus step key, not a live battle registration.

Rewards: trainer EXP, wallet coins (not source money-unit conversion), base catalogue item stacks. Validate structural caps, not actual economic balance, bag capacity or eligibility to award a special item. No arbitrary extra fields, raw Lua, AID/UID/storage allocation, source quest activation, daily/repeatable policy or save mutation.

## Runtime acceptance contract (not implemented)

Use a separate reviewed custom quest state under save v1's existing story state, with stable key and completed-claim identity. Define acceptance at exact NPC interaction, stage transitions, new eligible wild KO/catch event credit, no practice/arena/controlled-wild or replay credit. A boss objective requires a dedicated authorized encounter token and a trusted victory callback; ordinary boss/Gym practice wins never count. Final turn-in revalidates prerequisites and objectives, verifies complete reward capacity and all collected items, then commits consumption/rewards/progress atomically. Reload and failed reward claim must not lose progress or duplicate rewards. Do not attach arbitrary source numeric IDs. Native map export, reachable return routes, dialogue, quest tracker/minimap and controller tests are mandatory before activation.

## Remaining

Editor authoring UI, stable persistent draft library, actual event/claim runtime, NPC binding, item acquisition/catch restrictions, arena creation and route QA are separate work. The base choice list intentionally omits source-derived catalogue extensions and cannot certify loot, capture availability or walkability. Preserve prior live game and map while testing.

## Phase 6B — editor choice endpoint

`--choices --map SAVED_TARGET.otbm` returns the same base catalogue as the validator plus exact NPC name/XYZ choices from the saved spawn sidecar. Omits ambiguous occupied actor anchors and missing/opaque/empty tiles. Report carries saved map/sidecar hashes and catalogueSha256, readyToActivate=false; the editor must compare those with subsequent validation and refresh if stale. This does not certify NPC behavior or reachability.

## Phase 7A — isolated runtime transition candidate

See [Custom Quest Runtime Candidate](CUSTOM-QUEST-RUNTIME-CANDIDATE.md). The standalone candidate now implements one-time hunt/catch/collect state transitions and detached save claims. It is not loaded by the game or an executable draft importer. Trusted admission, event hooks, boss and NPC/UI integration remain pending.

## Phase 8A — reviewed test-only candidate export

After saving the draft and obtaining `--validate` output, use `python -B tools/quest-builder.py --export-candidate draft.json --map SAVED_TARGET.otbm --expected-review-sha REVIEW_SHA --confirm-test-only`. Redirect the result to a new local candidate JSON file if desired. No writes by the tool. Requires exact saved map/spawn (house if present) to match the currently exported Studio World v3 lineage in this trusted checkout. Rebuilds the review, checks exact exported NPC name/coordinates/ID, matching saved and exported wild placements, ordinary supported item policy and the Boss adapter's current radius/entry limits. Carries world/base data/item hashes and stable runtime definition/binding evidence; hash covers the exact payload JSON bytes. Test-only and readyToActivate=false, with pending QA listed; not a signature, automatic live quest, or proof of walkability/capture/drop eligibility. Build-side preflight `tools/admit-quest-candidate.cjs` verifies the explicitly approved payload hash, exact unpacked data/world/item bytes, existing map certificate/proofs, NPC and spawn binding evidence and actual runtime schema validator. Returns inert receipt only. No change to normal build order, saves, update feed or deployment; isolated build wiring and real local map QA are the next gate. Old map/reference aliases are not silently translated. If the saved map changed, first produce a new certified world export and re-review. A review may still contain old draft-stage blocker labels; export is only for a test candidate, not a claim that those QA gates are cleared.

Phase 8C adds the local-only Web Quest Test build and loopback server. See [runtime candidate instructions](CUSTOM-QUEST-RUNTIME-CANDIDATE.md#phase-8c--local-only-web-quest-test-build). A package and full explicit payload hash from the editor are required; the normal build remains unchanged.
