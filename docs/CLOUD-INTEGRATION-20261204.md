# Cloud integration and local source AI — 2026-12-04

Owner request: integrate on a separate branch, preserve local work, do not merge main,
change version/tag or deploy the shared web. Email explicitly cancelled.

## Preserved baseline and integration

Local/remote development HEAD74e83d0 was clean. npm ci and baseline npm test PASS.
Integration branch: integration/cloud-gameplay-036-20261204. Source-size90–110%,
375ms human walking, canonical Pokemon Speed,3x Fly/no flight or KO shadow,
save1/private GM/manual KO capture/Shiny/6+4 owned rules remain.

- Merged cloud/wild-ai-036 at5e2a919 once, including its three target ancestors.
- Cherry-picked only joystick delta d1b150d; did not duplicate target commits.
- Merged cloud/quests-parallel-036 at2cd1d13 for review and regression repair.
- Imported legacy item UI assets from separate feature/legacy-item-icons-036.

The Cloud handoff is preserved in CLOUD-TO-CODEX-20261204.md. Historical CI on a
Cloud branch does not certify this integrated runtime. Final validation is below.

## Reproduced failures and fixes

Joystick assertion was retained. Actual CDP pointer traces showed touchEnd with
the joystick contact released the joystick, leaving the skill finger held. CDP
touchEnd takes contacts to release. Correct the test to release the skill contact;
assert the exact original joystick pointer remains, one cast, further walking,
neutral/reverse, rotation release, outside release, drag rejection and real mouse
after touch. Target/combat tests now make the same simultaneous input explicit.
Production short-tap/ownership/ghost filtering from the Cloud delta is retained.
This is an observed test-input error, not an assertion deletion or phone claim.

Trainer/bag regression remained on the equipment category after consuming its
last spare bag. Assert that filter is empty, then use the real All tab and assert
20 occupied/free slots. source-rules-browser had a second stale40-slot Pokebag
expectation and attempted to re-equip the fresh starter; it now exercises a spare
Great Bag20 upgrade. Original capture/evolution/routing/ownership assertions stay.

## New source AI connections

`python tools/audit-wild-ai-source.py --local-source 'D:/3rd bbtk lvl'` reads only
allowlisted gameplay files, not DB/accounts/config/saves/executables.378/378
registered XML match archived decoded text, zero missing/drift after using the
exporter's actual legacy-font decoder. Eleven original event/spell/helper files reviewed.
WildDir/WildCast/WildAttack/WildTarget register wild rechange.lua; peaceful casts
require CONDITION_INFIGHT. WildAttack2 redirects a trainer attack to its summon.
Existing peace-list/retaliation behavior stays, including43 source peace names.

Runtime reads each registered XML's own attacks once and caches the result,
case-insensitively matching archived paths. Original mspawn/doAddWildLevel removes
level templates and recreates getPokeName(outfit) using doCreateMonster(base).
For registered level templates only, exact canonical-name and outfit matches
therefore use the base attack definition. Original template legs/feet still
supply level ranges; unknown forms do not inherit a different species' attacks.
The built browser uses actual sourceName Abra40–50, not just a direct base spawn.
Natural wildlife alone uses verified targetdistance and basic atk/range interval:
Abra3/1940ms, Gastly3/2160ms, Rattata1/2330ms, Snorlax1/3260ms, etc.
Range basic uses its original psychic element and native projectile31; atk uses
normal and magic22. Existing normalized offline damage amount/caps remain.
Sleeping/frozen/otherwise blocked actors cannot perform basic attacks.

Ranged actors approach or retreat through strict source collision/LOS to their
preferred distance, without occupying trainer/companion, bypassing transitions,
teleporting or inventing a low-health flight threshold. Settled actors avoid path
searches. Existing500-node path bound remains; an explicit offline limit of8
natural path searches per clock sample smooths crowds. Due actors remain due
when deferred; serviced actors advance their deadlines. This is a local
performance policy, not an original engine constant.

Wild named moves come from that XML and its species' full known catalog,
including reserve/passive entries; Dragonite has11 usable listed moves while
owned Pokemon retain6 active. Unsupported names/self-team helpers are skipped,
not silently cast on the player's companion. Original listed chances drive one
bounded selection pass; a failed chance pass cannot retry every350ms. Geometry
failures may retry350ms. Existing6s successful named cadence and bounded per-move
cooldowns are deliberate offline adapters; missing native scheduler semantics,
source internal chance multipliers and unlisted interval defaults are not
silently assumed. vocation.lua establishes getChanceCast for natural wilds as
0.3+level/200 (status/clone gates also apply); its combination with each Lua
spell's own chance and native attack scheduling is not ported by this batch. Catalog unlock levels and normalized damage/status/healing
budgets remain offline adaptations. Zero-damage controls apply bounded statuses;
source healing affects the wild caster. AI timers/caches are runtime-only and
clear on respawn, never save1 fields.

Still unported: full per-actor self/team support banks, hp/Snore defense scheduler,
all source Sleep Talk/Hide helpers for wilds, native target-change/staticattack
semantics, exact server scheduling/damage coefficients and variant attack gaps.
564 archive XML/1385 attacks/378 registrations are inventory, not100% AI parity.
Scripted Gym/arena/campaign opponents keep their prior authored scheduler.

## Legacy items and private owner request

Fifteen old client item IDs receive original DAT/SPR frame0 art, source IDs,
checksums and readable labels. Includes old containers, Pokédex/map/order,
portrait, placeholder nothing and four unearned badges. Counts/ownership are
preserved; an unearned badge does not grant a Gym victory. Legacy client tools
are clearly reference items; their functionality lives in the existing UI.
Rope/evolution remain hidden from bag/depot grids and usable through their
existing actions. Original source was not modified. The public asset pack has
no character/database data; its JSON has pinned LF checksum bytes.

Owner requested a separate Ultra Bag40 copy for private owner character. It is
outside repository/dist/CI, preserving original JSON, inventory/team/PC/depot,
full-map exploration and explicit GM capability. No automatic name/account grant. The existing private GM also offers one direct Ultra Bag40 equip, preserving current played progress and inventory; ordinary profiles are denied and larger bags are never downgraded.
The supplied old private snapshot's depot is empty; it cannot establish the
contents of a later played browser save. The reproduced catalog/sprite defects
are repaired generally for these IDs in both bag and depot, without deleting
or resetting any current user's storage. Importing an old private snapshot does
not merge progress from a later played save.

## Validation

Baseline logic and merged focused target/combat/joystick/Dex/bag/quest audits PASS.
New source-AI unit and built browser checks PASS: source ranged retreat on real
terrain, exact1940ms basic cadence, projectile31, separate11/6 move pools,
control/no fake damage, caster healing, peaceful gate, cooldown/save isolation.
Synthetic40-actor/60-tick source-map crowd checks path/effect bounds and reports
timings, with HP refills; it is not a natural balance or physical-phone FPS test.
Legacy browser decodes15 original icons and conserves12 placeholder items through
real depot transfers/save reload. Private Ultra copy is checked locally only.

Full local npm test, all67 browser suites and exact-head no-deploy CI are required
on the final checkpoint. Results pending until the verification addendum is saved.
Live web stays at the previously authorized90828d1/c7fb3711. No merge/deploy/tag.

## Final verification

Verified2026-12-05: runtime0127a1d0bf002e20c6a73b0e4d39089e097acaec / treeb3e903a0c7a6e56bf60c7faa084bac867e5ee155 passes npm test and all67 browser suites locally, and exact-head no-deploy CI3 (https://github.com/ronvotri/BBTK/actions/runs/47384907608) is Success,10m17s. Atomic quota checks now test both registry-write and active-save-write failures in one browser turn, preserving both storage keys and in-memory registry; earlier CI2 failed a live-autosave race across separate snapshots. Three-minute live-RAF smoke PASS180009ms/29718frames/18moves/4casts/3regions/36samples/reload. Actual source-template Abra40–50 resolves base AI while preserving original40–50 level range. Source-map ship route2414 steps and Venom111 steps pass with explicit approach/level/supplies/accelerated-clock fixtures. Fifteen legacy icons decode and real depot transfers/save1 conserve counts. Private Ultra Bag40 JSON stays outside Git/Web/CI; scoped GM one-time equip preserves a current played save and refuses ordinary profiles/larger bags. No real phone or full-original-parity claim. Main/version/tag/shared Web remain unchanged. See generated/cloud-integration-validation-036.json. Git transport was unavailable; the GitHub connector uploaded an identical verified tree and local pre-upload history remains at local/cloud-gameplay-before-api-sync-036-20261204. Later documentation-only commits do not change this tested runtime.
