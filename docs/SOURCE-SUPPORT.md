# Reviewed allied/control helpers — 0.1.27

Source evidence is packed actions/scripts/moves.lua plus lib/move effect.lua, lib/doDamageElement.lua and lib/area function.lua. Original D:/3rd bbtk lvl/data files were read only when verifying missing definitions and cooldown storages.

| Move | Actual Lua | Offline implementation |
| --- | --- | --- |
| Protection (2281) | area_3x3 magic25; allied doIncreasesDEFArea7s or15s with Focus, value1; repeated180; Focus consumed once | One-companion self-defense adaptation,25% defense contribution with existing55% combined guard cap,7/15s and original area/caster visuals. Replaces rather than stacks defense categories. |
| Emergency Call (2106) | Clear exhaustion10001–10007,10011 for allied area actors; doCreatureSetNoMove(false); magic24 | One-companion cleanup of sleep/slow/confusion/fear/burn/poison/seed, movement root release and attack-buff reset. Does not heal or reset any move cooldown. Keeps Focus, defense, freeze10020, silence10016 and other unrelated states. Normal casting restrictions stay in force. |
| Follow Me (2136) | doFollowMe5s marks enemies in getAreaXY(4,4,3); isSilence checks that enemy follow storage points at a valid caster. doAddTimeEffect192,4 emits one per second |5s source-derived silence on up to8 valid enemies in radius4, source192 at0–3s; target lock unchanged. Preserves stronger existing silence and removes only its own status when caster context invalidates. Source credit/reflect duplication is not copied into single-companion offline damage. |
| Dark Accurate (1332) | doRemoveImmune5s; caster126. doDamageElementTarget changes type0 to1 and consumes flag on the first immune interaction |5s one-use charge: first valid landed immune direct/basic/area/timed hit becomes neutral; later immune hits stay immune. Nonimmune/status-only interactions do not consume it. No global type-chart mutation or permanent bypass; no buff to incoming/periodic status/reflect paths. |

## Corrections to handoff assumptions

Emergency Call does **not** reset move cooldowns. lib/move effect.lua identifies10001 sleep,10002 slow,10003 confusion,10004 fear,10005 fire,10006 poison,10007 grass/seed and10011 attack counter. Source goback/order code uses41000+move index for real move cooldowns. Moreover034-exhaustion.lua writes os.time()+time: applying it to the additive10011 counter is a source bug. Offline clears the attack bonus safely rather than creating a timestamp-sized bonus. Its own cast cooldown is always spent once and preserved, preventing reset loops.

The source allied area excludes center value2. With one offline companion there is no allied raid group; Protection/Emergency deliberately affect the active companion, while preserving the source mask for visual placement. They do not create extra summons, active slots or multiplayer support behavior. Protection strength is an offline adjustment, not the original tier multiplier.

Charm remains pending: available Lua calls doAddCharmTime(cid,10,149), but no definition was found in D:/3rd bbtk lvl/data Lua or embedded action helpers. Static string inspection of Run.exe found known native APIs but not doAddCharmTime/isCharm; that is corroboration, not a full decompilation proof. Do not fabricate canonical attack-down, a hidden passive, or unknown sprite frames. Continue other pending rules while keeping this source gap explicit.

## Safeguards and tests

Buff/Follow ownership uses original pet/member/form/floor and world.clock; recall, replacement, KO, travel and expiry cancel temporary state. Follow respects safe/LOS/range/farm visibility, encounter separation and unselected Shiny exclusion; it never selects or discards a combat/capture target. These transient structures do not enter save v1.

Deterministic tests use actual active owners, Focus/7–15s expiry, original magic, status/CD distinction, stronger-status ownership, direct/basic/timed/AoE immunity charge consumption and preserved pure type chart. Headless browser tests cast real Chansey/Clefairy/Gastly slots, decode native effects25/180/24/192/126, and verify target lock. The complete logic/browser/offline/mobile/Other/capture/splash suites remain required. Physical-device testing pending.

Mapping222/264,42 pending, active193/212. Native projectile rendering remains3 reviewed rules;75 projectile and76 helper-rule gaps are not falsely counted complete. This is not full source/gameplay parity.
