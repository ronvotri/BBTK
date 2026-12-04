# Source Potion and Medicine effects — unreleased 0.1.36

Baseline: 1008bd99a7555564442c29f227624e5de390a133, [CI132](https://github.com/ronvotri/BBTK/actions/runs/47009227949) passed both complete suites. Runtime 9af2062ae5fe768085ffdccdc813190e8df13031 remains the last verified live checkpoint. Main and package version remain0.1.35.

## Source review and fix

The checked-in registered-source archive contains exact potion.lua (SHA256 8d9006b499d3c0f4e037ea600738fa5a9475d0bc22deae7785044167c68c8ce6) and medicine.lua (SHA256 8daa9115f8b3001d1bdc92532dcbaed8e17c5a488821298552812a1fe48c8bdc). The former emits doSendMagicEffect(getThingPos(item2.uid), 23) after a valid use. All five local active potions were missing the native magic effect. The latter emits effect25 at the receiving actor and removes effects/NoMove. Local status clearing already unblocks status-based movement, but the active member can be off-field or fainted; previously the effect used the stale pet coordinates. Anchor at the visible trainer in that case, as for existing reserve medicine.

Keep the current immediate percentage healing, global 8s potion cooldown, Gym/KO/full-health/stock/summon checks, existing reserve-member healing, status and target semantics, item cost and save1. Reserve potion use does not pretend to hit a different pet or the trainer; the original only targets a creature. Native effects still use the capture-ID guard. No new art or new status/buff resets. Potion source also has a duplicate 2272 branch, no matching 2273 heal branch, timed callbacks and Restore exhaustion writes; do not infer a replacement balance or claim those engine conditions are ported. Rare Candy's original player experience jump is deliberately not imported; keep existing +1 Pokemon level.

## Verification

Cloud accessed GitHub via connector but could not resolve github.com in its container. Before updating the ref, executed the exact core/combat/story/items/content/progression/balance modules fetched from the baseline using a bounded synthetic world with actual potion definitions and fixture effect metadata. The new shared test reproduced7 failures on the baseline (five missing FX, two stale anchors); all52 checks pass with the corrected module. This is a focused runtime-logic test, not npm test/browser certification. Added tests/item-effects.cjs, tests/item-effects-checks.cjs and tests/item-effects-browser.cjs to the unchanged full suites. Node test verifies exact Lua hashes and real effect metadata; browser test runs against actual built D. No previous assertions were weakened. CI on the new HEAD and actual host must be independently checked. No local source drive or deployment credential was assumed.

Evidence: generated/item-effects-cloud-validation-036.json.
