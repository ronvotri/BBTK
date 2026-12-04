# Original NPC Pokémon rewards — unreleased 0.1.36

Later integrated personal-roll restoration and native recovery scope: [SOURCE-HELPERS-036.md](SOURCE-HELPERS-036.md). The notes below describe this earlier reward checkpoint.

Parent 401cb749e66193f913b9546852e92b95c780932b passed CI99 (46876007987), deployment skipped. Continue draft PR15 on feature/quest-chest-town-return-036; main/package remain0.1.35. No merge, release or deployment.

## Original source evidence (read only)

- data/lib/bbtk function.lua, SHA256 a9d81db5089eb8195bfc20b20c37631f8e676c27289f2fe49e90aa1b61055cb7: doAddGender(item, gender) writes that item, honors an explicit value, otherwise uses getGenderRate. doMakePokeBall(cid, name, level, sex) defaults level to5 and sex through getSexByName; numeric sex4/5 maps to male/female, other numeric values to none. getSexByName has its own fixed species tables and a mixed50/50 fallback.
- data/lib/game rate.lua, SHA256 d62d278b5266b5c078b6ebd740f16ead522163723c7dfc5d15251eaebde30a9a: separate fixed male/female/genderless tables for getGenderRate. Do not conflate them with getSexByName's variant lists.
- data/npc/scripts/pokemon start.lua, SHA256 81cc43b861ba580b30c9ede9f7ee4bfdac62f2f9eddbe8b72a775f41d5972a39: Oak creates an item, sets its species and explicit random gender, level5, then grants it and six Pokéballs once through storage99999.
- data/npc/scripts/shiko.lua, SHA256 cbd04e03e0cf1791277c8d8e64a30e78dcb9deefaf216a9b8df571f6a9601e46: hunt stage4 grants Growlithe or Shiny Growlithe via doMakePokeBall without a level; 1–50 roll below50 selects ordinary,50 selects shiny, then stage5. This is a quest reward, not a new wild shiny spawn rate.

All four files already exist in the packed source library. Original files and archives are unchanged; no new asset import or source-library browser payload.

## Reproduced adapter defects and repair

The first39 production-browser assertions reproduced19 failures: default grants were level30, Oak's doAddGender changed the active member instead of the staged ball, and granted item metadata discarded the explicit gender.

New NPC grants default to source level5, respect explicit levels and numeric sex arguments (including Lua nil defaults), and attach gender to the newly added party/PC member. Source helper tables are parsed separately and cached at runtime; missing/drifted tables reject the operation instead of inventing species rules. doAddGender resolves the supplied party/staged-item UID; item grants carry that gender through delivery. Existing Helix/Shirye conversions continue their in-place preservation branch, retaining level/HP/XP/boost/gender/caughtBall and source prices. No automatic re-leveling of already-owned Pokémon or migration of previous gifts.

Party capacity remains six; overflow is sent to the existing save1 PC. Global givePokemon behavior and capture/box/chest/campaign rewards with explicit levels are unchanged. This batch does not enable old selling NPCs, change shiny spawn odds, or add source random stat bonuses from doAddStart: that helper remains outside the verified offline combat model. It does not claim full server helper equivalence.

## Verification

New tests/npc-gifts-browser.cjs runs actual packed Oak/Shiko/Casino Lua on placed NPCs. It covers both explicit Oak gender branches, both Shiko normal/shiny reward branches, Casino Porygon45000/Dratini30000 coin gates, party/PC delivery, original-member preservation, reward-once gates, save/reload, late item-overflow rollback, source fixed/mixed gender rules, explicit levels/sex and pending/nonactive-member UIDs. Forced RNG is test-local; production source reward odds remain untouched.

Baseline npm test passed on parent; parent CI99 had full Chromium coverage. Follow-up full npm test and npm run test:browser passed in headless Edge (74 new reward assertions plus the prior61 transaction checks). Controlled historical0.1.30 JSON/save reload and optional SW upgrade passed, preserving wallet, party/PC, bag/quick slots and schema1. Own CI pending push. Headless tests do not certify physical phones or the old30-minute endurance run for this head.

Remaining source blockers persist: absent Venom55003 placement,24 unverified wardrobe quest unlocks, unavailable original engine time/light implementation and physical-device QA. No fabricated unlock, chest placement, engine parity or release certification.
