# NPC transaction follow-up — unreleased0.1.36

Parent9cb1e7fb604c72f417d12c2755d70675763dc116 passed full CI98 (46871174384), deployment skipped. Work stays on draft PR15, feature/quest-chest-town-return-036. Main/package remain0.1.35; no release, merge or deploy authorized.

## Reproduced defects

Actual packed Lua and placed NPC sessions reproduced27 failing assertions in38 initial transaction checks: all ten Snowy styles refused the exact advertised balance, distant/floor-separated dialogue remained valid, and Helix accepted a conversion confirmation after the selected Pokémon changed. A later seven-original-ball check reproduced a separate failure for Master Ball: Helix's source list spells it `maste ball`, while original item metadata uses `master ball`.

These are defects in original Lua or the offline adapter, not missing sprites or license/entitlement gaps. The archived Lua is unchanged.

## Changes

- Snowy: change only the runtime comparison from `>` to `>=` for `colorball[msg].cost*100`. All ten source prices, charged-style IDs and currency scaling remain exact. A below-price wallet is still rejected; changing style does not change catch origin, Pokémon stats or inventory stacks. Save1 retains the style.
- All original Session requests revalidate same floor and source distance<4 before entering Lua. Original NPC onThink drops focus outside this range, but the local dialogue runner does not run a global NPC onThink loop. This closes remote trading/renaming/locking without inventing line-of-sight or NPC teleport rules. Preflight refusal happens before transaction snapshots: the original team/member/pet identities remain intact (five reproduced identity failures now covered). No new dialogue timeout is added; scheduled battle callbacks are unchanged.
- Helix: use the existing Shirye transaction safeguards for member reference/key after a quote, and reject confirmation during travel/battle. Cancellation, goodbye and changing to Helix's battle branch clear the pending conversion quote. Re-quoting the current member is allowed. This is explicit offline confirmation safety; it does not claim the original Lua pinned the member. Preserve the original500000xu price, boost>=20, lock checks and all three source conversions.
- Helix runtime source accepts canonical `master ball` in addition to the original typo alias. No new ball type or catch behavior is introduced.
- Remove an obsolete journal warning that still called the already restored Elite Four/Athena campaign unplayable when the content adapter is installed. No campaign gate, placement or reward changes.

## Validation

tests/npc-transactions-browser.cjs uses actual placed original NPCs, the production bundle and Fengari sessions. It verifies exact/insufficient funds for10 Snowy styles, member preservation/save, NPC range/floor boundaries, stale Helix species/member identity, cancellation/requote, source conversion prices/boost/lock/stats/reload, all7 original capture-ball styles, all3 Helix forms, remote Flint/Casino/Rye refusals and the journal. Source and native prices are not relaxed to pass tests.

Full npm test and npm run test:browser passed on this candidate (headless Edge), including61 transaction assertions. Controlled local0.1.30 save import/reload and optional SW update passed without forced reload, preserving schema1, party/PC, wallet, bag and quick slots. CI remains pending push. The prior NPC greeting/deep-service suite remains required, including Ronny, Shirye, Time Maker, Safari, shops and source quest scripts. Recheck save1 and keep CI results separate from the parent. Physical-phone behavior and the old30-minute endurance result are not recertified by these tests.

Remaining original-source limits from LOCAL-SOURCE-036.md persist: missing Venom UID/AID placement,24 unverified quest wardrobe unlock routes, native engine time/light implementation and physical-device checks. Keep PR draft until the owner accepts a verified release scope.
