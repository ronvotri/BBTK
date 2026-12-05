# Native scheduling, relays and owned skill order —2026-12-05

Current-status correction: commit `5a51731` already replaced the single-group limit described in the historical “Remaining limits” section below. `source-relays.js` now maintains independent `_sourceFollowGroups` and `_sourceRelayCloneGroups`; `tests/source-relays.cjs` covers before-self creation, reverse allegiance, clone collisions/HP/helper callbacks, expiry/recall and save isolation. Do not implement those two creation replays again or count them as remaining work. Native instruction-by-instruction/binary parity and actual multiplayer remain unverified. This note corrects the ledger; it does not claim a new runtime change in the LAN transport batch.

Unreleased integration branch `integration/cloud-gameplay-036-20261204`.
No merge to main, release/version/tag change, or shared Web deployment.

## Engine evidence

The local `Run.exe` PE resource identifies The Forgotten Server0.3.6. The binary
was read for its version/hash, never executed. No local monster/scheduler C++
source was found. The official historical repository provides a0.3.6-era
reference at commit `cd2fdc0c4d6d4fd06037daedf2b284f5567d8f49`:

- [Spell parser](https://github.com/otland/tfs-old-svn/blob/cd2fdc0c4d6d4fd06037daedf2b284f5567d8f49/monsters.cpp#L264): default interval2000ms/chance100, explicit XML overrides.
- [Scheduler](https://github.com/otland/tfs-old-svn/blob/cd2fdc0c4d6d4fd06037daedf2b284f5567d8f49/scheduler.h#L23) and [Lua timer binding](https://github.com/otland/tfs-old-svn/blob/cd2fdc0c4d6d4fd06037daedf2b284f5567d8f49/luascript.cpp#L8171): minimum Lua timer50ms.
- [Monster loop](https://github.com/otland/tfs-old-svn/blob/cd2fdc0c4d6d4fd06037daedf2b284f5567d8f49/monster.cpp#L750): defensive spell polling and static-attack/dance logic.

This matches the local version family; it is **not proof of custom BBTK binary
equivalence**. The later0.3 branch head identifies0.3.7 and was not used as the
selected release reference. Hashes and relevant source lines are in
`generated/native-schedule-reference-036.json`; upstream raw code is not bundled.

The378 registered XMLs contain150 explicit attack intervals,1235 default attack
intervals,148 explicit defensive intervals and2 default defensive intervals.
All378 specify staticattack90 and targetchange chance0. The two explicit named
attacks are Charizard Rage2000ms and Hitmonchan Demon Puncher1000ms.

## Scheduling changes

- Lua jobs reject negative/nonfinite delays and invalid callbacks. Due jobs run
  by deadline, with stable registration order for equal deadlines. Nested jobs
  wait for a subsequent bounded dispatch; invalid member/form/floor/travel/KO
  contexts are discarded. Production Lua timers use the50ms reference minimum.
- Synchronous relay callbacks use an explicit end-of-tick dispatch barrier,
  rather than being mislabelled as native Lua `addEvent(0)` timers.
- Recursive buff/Rest/Follow visual timers reschedule from current time instead
  of replaying a backlog after a late frame. Queues remain bounded and transient.
- XML defense intervals win; absent Snore/Splash intervals now use the2000ms
  version-family parser reference. A separate20-point/6000ms offline incoming
  budget prevents faster defensive polling from creating an unbounded burst.
- Staticattack90 means staying still90% of eligible settled movement decisions;
  the remaining decisions can take a legal cardinal dance step while keeping
  target distance and LOS. This is not a damage bonus. Existing source blocking,
  actor/NPC occupancy, transitions and roaming bounds still apply; no path search
  is added for a dance step.
- Existing offline named-skill global cadence6000ms/minimum cooldown15000ms are
  retained. A longer explicit XML interval is respected by the named cooldown.
  Do not claim this offline damage/cooldown model is the native server scheduler.

## Native-only fighting helpers

Four actual passive Lua handlers are now polled from XML independently of the
owned six skills: Demon Puncher, Demon Kicker, Evasion and Foresight. They retain
their registered range1, XML chance, source `getChanceCast('none')` conditions
and passive-chance multiplier. No extra owned active/passive slot is granted.

Demon Puncher honors its explicit1000ms interval, real elemental outfit groups,
source random power ranges, the100ms frozen-position magic152 and reviewed
burn/slow/freeze conditions. Demon Kicker honors source random2–4 hits at
0/300/600/900ms (the first Lua timer is clamped to50ms), live direction/area,
real original pose and one split damage budget. Evasion uses a valid unoccupied
nearby tile and keeps the same actor/target identity. Foresight only operates
against a Ghost form: `doDamageElementTarget`'s final `real` parameter replaces
elemental damage after immunity calculation, so it is normalized explicitly
rather than silently discarded as fighting-versus-ghost immunity. No native
server-sized damage values are copied into the offline HP pool.

All these helpers share the bounded incoming window and source/safe/floor/
summon/travel/status guards. They do not relay themselves: their Lua contains
no `doReflect` call. Source hashes are included with the native evidence.

## Relay bindings

`tools/export-source-relays.py` accepts only the two literal call forms actually
found in the283-script source archive:110 target callbacks and155 area callbacks.
The compact `assets/source-relays.json` is included in gameplay, not the raw Lua
library. Unit tests compare all265 bindings, source lines and SHA256s with the
archived original raw bytes. The generated ledger distinguishes before-self
and after-self callback placement.

- `doReflectTarget`: the original target may consume a single Reflect marker;
  Follow Me recipients are not substituted into this path.
- `doReflect`: eligible same-floor/in-range Reflect recipients and existing
  Follow Me links receive the actual supported callback. A Reflect and Follow
  link are independent Lua branches, within the offline recipient cap8.
- Reflected support/healing is support/healing, never a generic damage proxy.
  Reflected status-only control deals zero HP damage. Callback execution does
  not reroll the initial cast chance or spend the original member's cooldown.
- Native Reflect/Magic Coat uses a one-shot callback marker rather than the
  earlier small plain-hit damage-return adapter. Basic HP debits do not consume
  a spell marker. Replays do not recursively replay more relays.
- All reflected incoming delayed hits from one original cast share a finite
 20-point budget, rather than multiplying the same budget per reflector/pulse.
- Existing offensive decoys keep their divided owner damage budget. Their
  missing support/healing callback now updates actual clone HP/buff state;
  defensive buffs affect the real decoy hit recipient. No catchable wild,
  inventory item, permanent member or KO reward is created for a clone.
- Recall/form/floor/death/encounter changes invalidate queued work. No relay,
  timer or clone state enters save1. Automatic/unselected Shiny guards apply.

### Remaining limits

Two source scripts call the relay before their own callback: Follow Me and
Shredder Team. Replaying those callbacks would require multiple independent
Follow networks/clone-owner groups; the current offline engine still has one
active group. These two independent-network creation replays are explicitly
listed as unsupported, skipped without consuming a Reflect entitlement, and
never replaced by a fake damage/effect callback. Existing Follow links and
clone offensive/support callbacks are supported. The rest of synchronous
relays use the documented bounded dispatch barrier, so instruction-by-
instruction native ordering is not certified. Custom-engine binary parity,
multiplayer target selection and physical-phone behavior remain unverified.

## Owned skill ordering

The owner's latest ordering supersedes the earlier blanket sleep-slot rule:

1. Every actual species/form with Rest has Rest in visual slot6.
2. Stable single-target/utility skills precede AOE skills. Without Rest, an AOE
   tail ends in slot6; with Rest, the AOE tail ends just before Rest.
3. AOE classification uses reviewed geometry/timelines, not move-name guesses
   or merely `target=false`. Original indexes, unlock levels, cooldown banks,
   skill identities and learnsets remain unchanged.
4. Snorlax Sleep Talk stays passive; Dragonite Hyper Beam stays active and Sky
   Storm passive. Budget remains6 active+4 passive. Ditto keeps Transform.

Catalog audit:220 species/forms,199 with an AOE tail. Rest is slot6 for Jigglypuff,
Wigglytuff, Persian, Dodrio, Seel, Dewgong, Tauros, Snorlax and Big Snorlax.
Legacy recharge entries still address the original skill index after sorting
and save1 reload; browsing/ordering never rerolls Pokemon size or stats.

## Validation

Baseline `npm test` passed. New logic checks include265 raw-source relay bindings,
native timer deadlines/minimum/nesting, Reflect/helper/control types, Follow
scope/expiry, clone support and actual decoy HP, eight-reflector shared delayed
budget, explicit fighting-helper intervals, Foresight real-amount ordering,
Evasion collision/identity, static dancing, save/Shiny/recall guards and the
220-profile Rest/AOE/cooldown audit.

The added source-map browser suite checks keyboard F6 and actual touch slot6
Rest, all profiles, helper/target/status-only relay behavior and saved-state
isolation. This expands the browser suite to68. Final local `npm test` and all68 browser suites PASS. Source-map ship2414 steps
and Venom111 steps also pass with their existing level/supplies/accelerated-clock
fixtures. The generated balance-trial report reflects the new slot order, not
changed damage coefficients. See `generated/native-relay-validation-036.json`;
exact pushed-commit CI is checked separately. controlled fixtures and headless
mobile emulation are not a physical-device or full-playthrough certification.

## Follow Me ownership correction

The original `lib/bbtk function.lua:isEnemy` resolves10018 to its owner before
checking faction. A follower's area callback therefore keeps its real position
and life identity but uses the owner's faction. This applies to immediate,
control and timed damage, and to Protection/Emergency Call/Healarea recipients.
The helper's rounded7x7 matrix excludes offsets whose absolute coordinates sum
to more than4. Direct Harden/Recover/Rest continue targeting the actual caster.
A target reflection into its owner consumes the one-shot marker and causes no
friendly damage. Queued allegiance copies cancel on death, recall, floor or
link expiry; the single20-point budget covers incoming and outgoing copies.
Damage and healing amounts remain offline normalized; no claim of exact native
server coefficients or independent creation-network parity is made.
