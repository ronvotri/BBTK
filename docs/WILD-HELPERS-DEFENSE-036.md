# Wild helpers and defenses — 2026-12-05

Unreleased work on `integration/cloud-gameplay-036-20261204`. No main merge,
version/tag change or shared Web deployment. Source is read only.

## Source evidence and runtime

`tools/audit-wild-helper-source.py` reads 41 allowlisted original files under
`D:/3rd bbtk lvl/data`; checksums and relevant line references are in
`generated/wild-helper-local-evidence-036.json`. It never reads the database,
accounts, configuration secrets or client executables. The archived inventory
continues to match all 378 registered XML definitions.

- Parse registered defenses and original maximum health alongside attacks.
  Level templates still resolve their recreated base actor without changing
  their original spawn-level ranges.
- `hp.lua`: explicit XML interval (2,000ms), original random 1–3 and formula
  `sourceMax/3000 * roll + 1`, converted proportionally to offline HP. Recreated map templates use
  `level * getPokeInfo(base).hp * 2` from `doCreatePokemon` for the source
  maximum; direct definitions retain XML health. Preserve
  fractional HP and the original absence of an animated-text notification;
  do not inflate a fraction to a whole HP or display fake `+0` messages.
- Snorlax's separately registered Snore rolls XML chance70 and Lua chance70,
  requires sleep, chooses the original square radius1–3, uses effect146 and a
  bounded normal-element hit. It is not blocked just because ordinary skills
  are blocked during sleep.
- Sleep Talk requires sleep and rejects freeze/silence (plus existing offline
  paralysis/fear guards), XML chance50 followed by Lua chance50. Its reviewed
  six-branch move implementation is reused; it cannot fire while awake.
- Magikarp's defensive Splash uses its actual passive Lua registration:
  XML chance70, internal `55 * getChanceCast`, effect173 and a3×3 water area.
  It is not the active move's timeline. Normalized damage stays bounded.
- Each natural wild has its own transient buff bank. Restore eligible XML
  self-support entries, including Harden, Defense Curl, Rage, Agility, Strafe,
  Calm Mind, War Dog, Iron Defenses, Protect/Acid Armor, Reflect/Magic Coat,
  Charm, Focus, Hide/Invisible, Miracle Eye and Dark Accurate. Support cannot
  accidentally run the companion-only implementation on the player's member.
- Helper internal chance uses the actual integer `math.random(1,100)` threshold
  and natural-wild multiplier `.3 + level/200`, separately from the XML roll.
  Healing uses its own reviewed internal chance as well.
- Hide expires at2,900ms, hides the wild art and rejects incoming ordinary
  damage/status. Protect refreshes only up to the original15-second ceiling.
  Buffs expire and cannot survive a death/respawn or enter save1.
- Protection and Emergency Call use the original rounded7×7 recipient shape,
  with at most8 natural allies, same floor, LOS/safe guards and no implicit
  Shiny bystander support. Scripted encounters and the player are separate.
  Emergency clears the actual source status categories, including freeze and
  silence, without changing cooldowns or inventory.
- Healarea can be selected for a wounded ally even when its caster is healthy;
  apply one normalized caster-health amount per eligible ally. Focus belongs
  to the caster and is consumed by reviewed healing/Protection interactions.
- Attack buffs are included before the existing incoming damage cap and
  multi-hit budget split. Defender buffs reduce actual incoming wild HP loss.
  Immunity break receives the actual attacking wild on direct/timed paths;
  speed buffs affect real movement. Health costs bypass ordinary defense.

## Deliberate offline adapters and remaining parity limits

This is source-backed behavior within the existing offline balance, not native
TFS execution. Attack/defense buff percentages, normalized incoming cap20,
one global six-second named-skill cadence, minimum15-second named cooldown,
40% healing trigger, maximum8 allies, bounded visual queues and the existing
small damage-return Reflect/Magic Coat adapter remain offline choices.

An XML defense interval takes precedence. Snore/Splash have no explicit interval
in the supplied XML; their fallback is the existing six-second offline cadence,
not a claimed native engine default. Delayed frames do not replay a burst of
missed healing or defensive hits. Peaceful/unprovoked, safe-zone, floor,
travel, KO/manual capture and encounter guards remain in force.

Native default spell scheduling, targetchange/staticattack behavior, and every
possible cross-actor `doReflect`/Follow Me/clone callback combination are not
certified equivalent. Existing owned-Pokemon adapters are preserved. This
batch does not add invented XML attacks, quest gates or source engine constants.

## Percentage display correction

Owned info previously printed `(sizeScale - 1) * 100` as though it were an
absolute size: a normal Pokemon showed `0%`. It now displays absolute ratios:

| Size | HP capacity | Movement-speed factor |
| --- | --- | --- |
|90%|90%|110%|
|100%|100%|100%|
|110%|110%|90%|

This changes text only. Native sprite pixels, stored size, actual health,
Dex measurements, 90–110% variation and save1 migration are unchanged.

## Validation

Baseline `npm test` passed before edits. New unit regressions cover actual
registered HP/Snore/Sleep Talk, sleep/freeze/awake gates, exact helper roll
boundaries, defense expiry/15s cap/respawn, Hide, ally isolation, focused healing,
immunity expiry, attack budget, movement and save isolation.

Source-map browser checks exercise Hide, sleeping Snore/Sleep Talk, the existing
source-template ranged retreat, and40 actors/60 controlled ticks. Owned-info
browser assertions check90/100/110% and preserve the native-art, shadow, flight,
travel, size/HP and save regressions. These are headless mobile emulation and
controlled fixtures; they do not certify physical phones or a full playthrough.

Final `npm test` and all67 browser suites PASS locally. The source-map crowd
fixture used40 actors/60 ticks (about1.05s total/max tick37.1ms on this run);
this is a synthetic headless sample, not a guaranteed frame rate. Source-map
ship and Venom route regressions also pass with their existing level/supplies/
accelerated-clock fixtures. Portrait390×844 and landscape844×390 previews show
`Kích thước100% · HP100% · Tốc độ100%`; whitespace is present in the UI.
See `generated/wild-helper-validation-036.json`.
The integration-only GitHub workflow runs logic and the complete browser suite
after push and contains no deployment step.
