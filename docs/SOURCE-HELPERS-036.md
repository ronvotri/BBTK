# Native NPC recovery and source personal rolls — candidate0.1.36

Parent0969f7f passed CI100 (46879681511), deployment skipped. Continue draft PR15 on feature/quest-chest-town-return-036. Main/package remain0.1.35; no merge, release or Cloudflare deployment. Candidate ZIP is for local owner testing, not a new published version.

## Native Nurse Joy pose and recovery

Read-only source heal.lua SHA2566258228f8d715c8e5021310fd716d8fa930dce19d8e5b20be26f4f95fa7ab051 requests look958 for400ms only when the NPC name is Nurse Joy. It was absent from the playable asset packs; doSetCreatureOutfit also ignored NPC IDs. Original DAT/SPR extraction was isolated on feature/npc-action-assets-036, commit61db33f (gameplay cherry-pickdd41935). assets/native-npc-actions contains the exact sprite IDs, one-frame/four-direction native sheet, source/PNG/pack checksums and preview. Pack is4208bytes; no generated frames. Original files unchanged.

Temporary NPC poses now use world.clock and actor identity, expire at the source duration, and never change base NPC looks or save1. Both the actual recovery UI and original Lua NPC API use the native pose. No NPC machine animation or sound is invented. Existing menus pause the local world clock; the pose's400ms is active simulation time. Other literal NPC pose requests were not found in the original NPC directory; clothing shop requests are existing trainer outfit previews.

Recovery UI now recognizes status-only party members and cooldowns on reserve members, not only HP/current-member cooldowns. The existing whole-party recovery implementation/gym/proximity gates remain. Native healing effects139/23 use their own original sheets; capture effects remain quarantined. Render tests exercise the actual NPC depth renderer and the native pose pixels.

## doAddStart source rolls

Source data/lib/bbtk function.lua SHA256a9d81db5089eb8195bfc20b20c37631f8e676c27289f2fe49e90aa1b61055cb7 defines ordinary bonuses ATK1–10, DEF1–5, HP1–15, cooldown1–5 percent; Shiny overrides to1–25/1–15/1–35/1–10 after the four ordinary rolls. Resistance points1–5 and33/100 type selection from18 literal types are retained. The five original legends (game rate.lua) override to all/5–10 points. Canonical lowercase species keys are used, consistent with the existing NPC/capture adapters.

src/source-traits.js derives the literal ranges/types/legend list from the already packed source, rejects drift, and rolls in source call order. Actual original Lua is executed as a test oracle for16 deterministic ordinary/Shiny/legend cases; this is stronger than comparing the JS implementation to itself. No new wild shiny spawn rate is introduced.

New gifts, source starter-item grants and successful manual KO captures initialize personal rolls once. NPC item grants retain the attributes already rolled on that item rather than rolling twice. Existing owned Pokémon without sourceTraits stay neutral and are never rerolled. Optional bounded sourceTraits survive save1, JSON import, party/PC transfer, source conversions and ordinary member copies. Invalid imported fields are bounded/rejected. The owned info window shows the four actual personal bonuses.

Existing offline damage/cooldown formulas, encounter density, base stats and constants remain. Personal ATK scales the attack-stat term before the one-cast budget is split; basic attack is adjusted once. Personal DEF/HP adjust normalized incoming damage inside its existing2–20 cap (type immunity still0). Source cooldown formula is cd/((100+bonus_cd)/100), applied once when a real cast spends its cooldown. Six active/four passive, cast throttle, one KO reward and weighted multi-hit budgets are retained. This is the source personal-roll mechanic adapted to the established offline combat model, not identical server damage math or new gender/clan modifiers.

Resistance type/points are preserved as source data only: the available Lua has writers/getters/display text but no verified combat consumer for restype/respoint. No invented resistance multiplier is applied or advertised in the player UI. Original engine behavior for these attributes remains unverified.

## Verification and owner test focus

- tests/npc-actions.cjs: exact source call, static native metadata and PNG/pack hashes.
- tests/npc-actions-browser.cjs:16 real UI/API/render assertions, status-only/reserve cooldown recovery,400ms expiry, remote refusal and save isolation.
- tests/source-traits.cjs: original ranges/legend/type table, endpoints and save bounds.
- tests/source-traits-browser.cjs:29 checks, including16 actual original-Lua comparisons, gift/capture initialization, no reroll, legacy neutrality, save/PC, visible bonus info, real reciprocal cooldown and maximum-bonus two-hit Bone Rush sharing one damage budget.
- Existing74 gift and61 transaction assertions remain required, together with the complete logic/browser suite, controlled0.1.30 save/SW update and offline/mobile checks. Full npm test and npm run test:browser passed locally in headless Edge, along with controlled0.1.30 JSON/save and optional SW upgrade/reload. Own CI pending push; old30-minute endurance is not recertified. Headless viewport checks are not a physical-phone test.

One-real-minute smoke on this integrated build passed:60001ms wall,55421.8ms game clock,12861 RAF callbacks,6 steps,3 casts,122 damage,3 regions,12 samples and save/reload. This controlled headless workload is not physical-device FPS/RAM or a new30-minute certification.

For local testing: heal at Nurse Joy with poison at full HP or a reserve Pokémon still on cooldown; close the dialogue to see the400ms pose finish. Inspect a newly received/captured Pokémon's personal bonuses; deposit/withdraw and reload. Import an older save and confirm existing members keep their previous stats. The official live site is unchanged.

## Remaining source limits

Venom UID/AID55003 is absent in the exact original OTBM; no legitimate replacement location is known.24 wardrobe quest storage awards remain unverified. Native engine source for world time/light/shader entitlement is absent; reference lighting is explicitly optional.185 unregistered monster XML and damaged/missing NPC/coordinate links remain reference-only; unsupported non-Kanto content is not silently added. Four-layer engine semantics and physical device measurements are unverified. These gaps cannot be truthfully marked complete from the supplied files; no fabricated placement/unlock/art/engine parity.
