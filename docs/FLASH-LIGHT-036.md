# Creature-bound Flash — 0.1.36 candidate

CI #86 (46808064830) passed on 36ef857a. Source archive order.lua lines 397–400 checks Flash HM and calls doSetCreatureLight(poke, 8, 215, -1). Source intensity 8, palette 215 (white), no guessed expiry. Audit now asserts literal and reports nearby archived light/world-time references. Original engine/recall/reset/world-clock implementation is not present.

## Local adapter

- Replace legacy story.flash boolean and screen-centered brightening. Both Other paths use one World action. HM, healthy summoned companion and same floor required; no combat cooldown, target change, new save field, or additional active slot. Retain local toggle-off convenience, not verified original off semantics.
- Bind runtime actor/member/key/form. Invalidate on recall/new actor, swap, KO, loss of HM/form, travel and floor mismatch. New World/old JSON never activates Flash; legacy story.flash may be retained but ignored. Actor replacement after stairs/relocation also loses light, conservative until source evidence. No original server timer assumed.
- Add light at actual interpolated companion location in draw path, override its DAT outfit light. Existing viewport/floor/cap/buffer limits. With preview off, cave Flash alone activates compositor at local ambient 64%; normally lit surface stays unchanged. DAT lights remain opt-in. Old unlit cave vignette fallback. No original ambient/day-night claim.

## Verification

Logic tests: exact pair, no timer, target, on/off, old save, recall, swap, KO, actor/floor isolation. Browser: actual Other menu, real draw hook, companion position, source white radius 8, cave-floor compositor fixture without Settings, pixel output and release. Fixture is not a real cave map visit or physical device. Run npm test and npm run test:browser on new head. No merge/deploy until old-save/live gates.

## Dense light priority (candidate)

The previous nearest-only collector could discard visible Flash when the source budget was full or deduplicate it behind a coincident decorative source, leaving lightingFlashComposed false. Preserve Flash ahead of ordinary sources; promote matching rounded key to actual Flash center without duplicate brightness. Same 128-source budget, viewport/floor guards, source raw [8,215], no state or save changes. This is an offline rendering safeguard, not an assertion about original server priority. New tests cover full-cap compositor and exact duplicate promotion. Pending full CI; endurance #1 unchanged.

## Codex handoff

Priority checkpoint 767138e8094ad4ade4b8b67e1d214b60e1f94b1b included in the handoff descendant; run full CI on the exact new head before claiming PASS. The successful endurance run covered its parent, not this priority change. See CLOUD-TO-CODEX-036.md.
