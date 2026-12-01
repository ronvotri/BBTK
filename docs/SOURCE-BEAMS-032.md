# Source skill batch 0.1.32

This batch adds ten explicit source mappings: Signal Beam, Aurora Beam, Zap Cannon, Electro Ball, Super Vines, Bullet Punch, Take Down, Miracle Eye, Splash and Crabhammer. Source evidence is the packed `actions/scripts/moves.lua` and `lib/move effect.lua`; original files remain read-only. The withdrawn owner request to resize/reposition UI is not applied.

## Implemented behavior

- Signal Beam uses the source bug element, thirteen-cell directional matrix and four native anchors75–78. Its north branch reads undefined `pos` in Lua; the web repair initializes that position from the caster, preserving the literal offset.
- Aurora Beam uses six directional cells, native63/64, impact169 and the helper's20% freeze roll for7 seconds. Existing sleep/freeze prevents a second freeze.
- Zap Cannon uses eighteen directional cells, native69/70 plus per-cell114 and impact125. Source slow lasts5 seconds, halves movement speed, respects Ground immunity and does not refresh existing slow. Native125 repeats each second while active and pauses during sleep/freeze.
- Electro Ball is offensive with caster198 and eight surrounding cells/impact125. Super Vines has four separate source caster offsets79–82 and twenty hit cells/impact175. Bullet Punch retains the nine-cell directional area and87–90 anchors.
- Take Down sweeps seven cells at150ms intervals, with153 flashes on alternate cells. It retains the offline one-hit-per-creature/bounded damage budget; no recoil is invented because the source branch has none.
- Miracle Eye reuses the documented Dark Accurate adapter: five-second charge, exactly one immunity-breaking hit, native138. This is deliberately bounded, not permanent immunity removal.
- Splash is an offensive source reserve rule with173/174, not canonical Pokémon Splash or generic healing. No current151-species active slot owns it; this batch does not inject a new learnset. Crabhammer uses original target156/water.

The existing offline damage cap, max8 area victims, LOS/range/safe-zone rules, target lock, selected-Shiny protection, six active/four passive limits and save1 remain. No projectile images were imported or newly wired in this batch. Global offline status immunities and one-companion support adaptations remain; mapping is not a claim of complete original-server equivalence.

## Coverage and validation

Coverage now232/264 explicit mappings,32 pending; active198/212. Projectile timelines remain75 pending and helper inventory76 pending (overlapping categories). `reviewedHelpers` identifies the two newly bound freeze/slow calls without marking other unknown helper behavior complete. Charm's `doAddCharmTime` definition has not been located in the supplied Lua; do not guess canonical attack reduction.

`tests/source-beams.cjs` checks literal matrices, all four native anchors, actual active casts, damage/cooldown/target retention, freeze boundary, slow duration/half-speed/immunity/no-refresh, Shiny collateral exclusion, source timeline spacing and save schema. `tests/source-beams-browser.cjs` casts four real active slots against actual loaded map cells and decodes/draws the corresponding native effect sheets in a headless mobile browser. Full logic/browser suites must also pass for the published head. Emulation is not physical-phone verification.

Prior0.1.31 main a3ee85f995bec810b225bcc3784f004358c93a06 passed CI/deploy68 (46704557726), actual live boot, controlled30→31 optional update and production import/reload of a30 save. This is prior-release evidence only; verify32's own CI/deploy before calling it live.

Local verification: full `npm test` and full `npm run test:browser` passed, including the new source-beam cases. The version-only32 rebuild and beam browser check also passed. CI and actual deployment are still separate release gates.

## Newly found source inventory omission

A quote-aware read of `moves.lua` finds265 named `moves` branches, but the existing exported metadata/compiler/auditor inventories contain264. The omitted branch is `Rock n'Rock` (double-quoted Lua name with apostrophe); old parsing also merges its effect166/confusion/power9 metadata into Roar. The empty `params` check is not a move and must be excluded. Thus232/264 and32 pending above describe the existing exported inventory only: there is additionally one unexported/unmapped source rule (33 named rules without a mapping). Fix the exporter, compiler and audit together on the next reviewed batch, add a regression for quote matching and branch boundaries, and import corrected packed metadata separately from native art. Do not guess Roar from its contaminated old metadata. This batch leaves pending Roar gameplay unchanged.
