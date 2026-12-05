# Independent native relay groups and Web test update —2026-12-05

Branch: integration/cloud-gameplay-036-20261204. Base9ae24c1 passed exact-head
CI6 https://github.com/ronvotri/BBTK/actions/runs/47412026020. The owner's latest
request authorizes updating the existing Web URL after verification; Git main,
version0.1.35, tags and private saves remain unchanged.

## Source evidence and implementation

- `spells/scripts/Normal/follow me.lua` and `shredder team.lua` call `doReflect`
  before their own `castspell`. Creation relay dispatch therefore runs
  synchronously before creating the primary caster's group. It cannot recurse
  through the inner callback or fire twice through beginActorAction.
- `lib/move effect.lua:doFollowMe` stores one owner per affected creature and
  removes each link after5s. A transient map retains independent networks,
  one-level native owner/faction resolution, per-link expiration on recast and
  actor/member/form/floor/travel identity. Existing caster locks prevent cycles.
- Source Shredder Team creates2 images, or3 for Scizor, and removes them after12s.
  `isImage` rejects clone-of-clone generation. Runtime maps preserve independent
  groups rather than overwriting the owned group. Every group draws original
  exported outfit art, including a verified monster-definition fallback where
  a base species has no sourceLook field. All groups block occupied tiles.
- Wild/reflected groups retain helper buffs/HP, decoy interception, owner death
  and recall cleanup. They are ephemeral actors, never wild rewards/captures,
  party members or saved items. Self-sacrifice health costs bypass decoys.
- `assets/source-relays.json` retains265 literal rules (110 target/155 area),
  records the2 beforeSelf bindings and no unsupported independent creations.
  The exporter remains read-only and verifies exact archived Lua bytes/calls.

## Offline adapters and limits

This completes the two previously identified independent creation paths, not a
claim of full custom C++ engine equivalence. Existing silence and clone-decoy/
shared-damage-budget adapters, normalized HP/healing, safe/LOS/encounter/Shiny
checks remain. Groups are bounded (8 Follow networks,8 actors per network;
8 reflected/wild clone groups plus the owned group) and one active group per
caster replaces its earlier group. Clones retain the existing offline assist/
decoy model; this does not reproduce native image AI instruction by instruction.
No additional sprite frame or original quest condition is invented.

## Verification

Logic regressions cover independent before-self generation, both faction
orientations, per-link recast expiry, the source Scizor count branch (isolated
catalog alias fixture; no Gen2 release), image recursion guard, collision/HP/
helper/lifetime, owner death/recall and save/party isolation. The source-map
browser regression decodes real exported art, draws all4 images from two
simultaneous groups, checks occupied cells and targeted cleanup, then verifies
before-self Follow ownership. Full local/CI and publication evidence is recorded
in generated/independent-relays-validation-036.json and delivery manifests.
Headless portrait/landscape emulation is not a physical-phone test.
