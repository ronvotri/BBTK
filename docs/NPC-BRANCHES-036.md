# Original NPC branches — candidate 0.1.36

Source remains read-only. This checkpoint connects source-supported NPC paths without changing combat balance, save schema 1 or the owner's Kanto scope.

- Bill: display all 17 source mastery titles in trainer information; preserve the 15 actual Pro Box pools and normalize the source leaf alias to grass, including old queued boxes. Steel/dark promotions are unavailable because their reward pools are missing; rejected requests preserve progression.
- Pokéball lock: use the actual saved calendar expiry instead of renewing a fabricated date whenever read. Expired finite locks stop blocking transactions; old boolean-only locks remain protected. Original 1–30 whole-day dialogue is reachable from mobile choices and rejects invalid input without mutation.
- Suny: expose the original nickname keyword and retain the boost-10 gate. Rye's displayed price now agrees with its unchanged numeric source charge (2,000 local coins).
- Casino Coin: repair the source affordability expression to match the unchanged one-coin unit cost; reject nonpositive/fractional quantities. The UI can reach the original 45,000-coin Porygon exchange without thousands of repeated taps.
- Replay all 20 original Mite furniture offers and nine Flint stone buybacks with their actual item IDs, prices and package rules.
- Build: inject bundled JavaScript through replacement callbacks, preserving literal dollar replacement tokens. A real source price string previously reproduced malformed built HTML and startup failure; every built inline script is now syntax checked.

## Evidence

`tests/master-lock-browser.cjs` passes 307 focused checks, including two original-Lua lock oracle cases, all source mastery aliases/pools, legacy save behavior, actual NPC dialogues, exact-balance exchanges and portrait/landscape bounds. `tests/build-inline.cjs` validates the real built HTML. Full local suites, exact-head CI and online verification are recorded separately after completion.

`generated/npc-source-coverage-036.json` accounts for all 31 original NPC script files. Each entry distinguishes implemented source Lua, explicit offline adapters, owner design overrides and source-limited branches. This is an inventory, not a claim of full original-engine parity.

## Genuine remaining source limits

No Bill steel/dark reward pools are invented. Ronny rental is explicitly under maintenance in source. Ly Ly supplies only a greeting/storage flag. Twenty-four quest wardrobe unlock writers and the original Helix battle helper/team remain unverified. Original missing chest placement/reward data, engine C++/audio and absent animation frames remain documented in the restoration ledger. Physical-phone testing and full engine equivalence remain unverified. No new artwork, database, credentials, main merge, release version or tag is introduced.

## Verified publication

Runtime `9580e85e3705bf241a2fd849587d30731a96017f` passed full local `npm test` and `npm run test:browser`, then exact-head [CI126](https://github.com/ronvotri/BBTK/actions/runs/46982828435). Production `6fb46085` updates the owner-authorized existing URL;307 actual-host focused checks,23 file hashes, save1/mobile/animation/HM/offline reload and zero page errors are recorded in `generated/npc-branches-validation-036.json`. All31 current source Lua files match the archived checksums. Native UI was visually reviewed. Main is unchanged; no release/tag/version bump. The earlier regression expected a Lua failure on coin shortage; it now checks complete-save preservation and explicitly re-enters the original buy state before retrying. No assertion was removed.
