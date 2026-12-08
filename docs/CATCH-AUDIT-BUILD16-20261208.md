# BBTK — Catch audit Build 16 & offline balance proposal (2026-12-08)

## Checkpoint and scope

- Released gameplay/package baseline: [6225f7e](https://github.com/ronvotri/BBTK/commit/6225f7eb6541d8656064ed6ccb052d034c543053), branch `release/build16-touch-candidate-20261208`; Build 15 checkpoint 096cbab.
- Prior session reported Web and auto-update PASS and native release assets available; this document does not independently revalidate publication.
- Cave visibility fix is separate [PR #56](https://github.com/ronvotri/BBTK/pull/56), c1b5642; do not overwrite it or base work on outdated main.
- Owner direction: offline, still grind/scollect, but substantially increase capture success so rare Pokémon do not require hundreds of defeats. Preserve this baseline even after balancing.
- Original audit conversation: https://chatgpt.com/g/g-p-6b0e2b6bafa0819184311dfa3945186d-buu-boi-than-ky/c/6b17f49d-4218-83ec-8162-c352b5caf89d

## Verified source paths at baseline

- [src/source-rules.js](https://github.com/ronvotri/BBTK/blob/6225f7eb6541d8656064ed6ccb052d034c543053/src/source-rules.js): `sourceCatchPlan`, `rollSourceCatch`.
- [src/core.js](https://github.com/ronvotri/BBTK/blob/6225f7eb6541d8656064ed6ccb052d034c543053/src/core.js): `catchTarget` checks KO, range <= 5, line of sight, safe zone, stock and source exclusions; consumes one Ball and corpse for each allowed throw. Source plan overrides fallback (25–95%); fallback is not the public source-data path. Captures preserve level, shiny power, size, party/PC destination, ownership wrappers and save format.
- `assets/content.json.gz.b64` contains gzip/base64 JSON including catchRates and ballRules. `src/content.js` installs ballRules into itemCatalog (`ballRate`, master, oncatch/onfail). `assets/source-rules.json` defines legendary/fossil exclusions. `tests/source-rules.cjs` tests legacy boundaries; update the runtime expectations deliberately when changing balance.
- Source plan resolves Shiny to its base species. Before calculating, the legacy code walks up to two level evolutions if evolution level is strictly below wild level, even if wild has not evolved. Paras Lv58 thus uses Parasect rate 75 rather than Paras 190.
- Safari storage 60003 == 1 doubles **all** ordinary Ball multipliers (not only Safari Ball). Catcher outfit IDs 790/791 set catcher=0.02 before multiplication by species rate. Only 10% of throws use the active Pokémon level branch.

| Ball | Item ID | Legacy factor |
|---|---:|---:|
| Pokéball | 2147 | 1 |
| Great Ball | 2642 | 2 |
| Super Ball | 2645 | 3 |
| Ultra Ball | 2146 | 4 |
| Safari Ball | 2644 | 1 (2 in Safari) |
| Mega Ball | 12645 | 5 |
| Master Ball | 12646 | 100% if eligible |

### Exact legacy mathematical reference

Let L=wild level, T=active Pokémon level (minimum 1), R=effective catch rate, B=Ball factor, S=Safari multiplier (1 or 2), C=0.02 for Catcher, otherwise 0.
M = max(1, floor(2 * L * 255)); M2 = max(1, floor(M * 10 / T)).
For a discrete uniform integer roll U in [1,m], success iff U <= (B*S + m*C)*R.
P(m) = min(1, max(0, floor((B*S + m*C)*R)/m)).
Overall chance = 0.9*P(M) + 0.1*P(M2). Master succeeds only after eligibility check. Missing/nonpositive rate or invalid level blocks capture.
Catcher can cause near/at 100% due to additive term C*R (e.g. Parasect R=75 gives 1.5 before Ball term). Five Kanto legendaries and five Kanto fossils were reported excluded even for Master Ball; exact list resides in source-rules.json.

### Prior Build 16 audit (per allowed throw, %)

Active Lv74; no Catcher/Safari. Only Paras Lv58 was an observed example; other levels illustrative. Retained figures from prior audit; rounding not exact.

| Wild | Lv | Poké | Great | Super | Ultra | Mega |
|---|---:|---:|---:|---:|---:|---:|
| Pidgey | 5 | 16.41 | 28 | 37 | 46 | 55 |
| Pikachu | 15 | 4.07 | 8.15 | 12.22 | 16.30 | 20.37 |
| Abra | 20 | 1.61 | 3.22 | 4.82 | 6.43 | 8.04 |
| Paras | 58 | 0.42 | 0.83 | 1.25 | 1.66 | 2.08 |
| Gengar | 60 | 0.24 | 0.48 | 0.72 | 0.96 | 1.21 |
| Dragonite | 70 | 0.21 | 0.41 | 0.62 | 0.83 | 1.03 |
| Snorlax | 70 | 0.11 | 0.23 | 0.34 | 0.46 | 0.57 |

Prior audit calculator: Snorlax Lv106 vs active Lv106, Mega, no Safari/Catcher, R25: ~0.453% per throw, ~221 defeats expected, ~36.5% chance >=1 success after 100 independent trials. The absence of retries on a single corpse makes this expensive for offline.

## Proposed offline tuning v1 — candidate, not released

Keep raw source data, exclusions, Ball IDs/factors, inventory consumption, corpse consumption, Master Ball eligibility, save schema, Shiny base rate, source ownership, and drop/encounter rules unchanged. Use each encountered species' own catch rate, no automatic evolution penalty. Mild level scaling; every throw benefits from up to 20% higher active level bonus. Catcher is a 15% multiplicative base-chance bonus rather than legacy additive explosion. Safari retains the existing all-ball factor. Ordinary Ball cap = 90%; Master = 100% if eligible. No pity system and no new RNG or save fields.

Formula (probabilities in [0,1]):
```js
base = (0.25 * (R / 255) ** 1.15 + 0.004)
levelFactor = max(0.65, 1 - (L - 1) * 0.0035)
companion = 1 + min(0.20, max(0, T - L) * 0.005)
q = min(0.90, base * levelFactor * companion * (1 + C))
chance = min(0.90, 1 - (1 - q) ** (B * S))
```
Here C=0.15 for Catcher otherwise 0. Use one uniform [0,1) draw. Cap is intentional; the power expression creates diminishing returns so even common Pokémon benefit from progressively better balls. R must be the encountered base species' valid original catchRate, not its next evolution. No separate Shiny penalty; Shiny encounter rarity is already significant.

### Candidate estimates (active Lv74, no Safari/Catcher; corrected using packed source)

Packed Build 16 source catchRates was independently gunzipped and inspected: 250 numeric entries, all in [1,255]. R255 Pidgey, R190 Pikachu/Paras, R200 Abra (not the originally estimated 100), R45 Gengar/Dragonite and R25 Snorlax. Candidate percentages below are recalculated using these values. All rates are %; expected defeats = 1/p for independent attempts and excludes time to find/defeat each Pokémon.

| Wild | Lv | R | Poké | Great | Super | Ultra | Mega | Mega expected |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Pidgey | 5 | 255 | 30.05 | 51.07 | 65.78 | 76.06 | 83.26 | 1.2 |
| Pikachu | 15 | 190 | 20.80 | 37.27 | 50.31 | 60.65 | 68.83 | 1.5 |
| Abra | 20 | 200 | 21.63 | 38.58 | 51.86 | 62.27 | 70.43 | 1.4 |
| Paras | 58 | 190 | 15.75 | 29.03 | 40.21 | 49.63 | 57.56 | 1.7 |
| Gengar | 60 | 45 | 3.23 | 6.35 | 9.37 | 12.30 | 15.13 | 6.6 |
| Dragonite | 70 | 45 | 2.94 | 5.80 | 8.57 | 11.25 | 13.86 | 7.2 |
| Snorlax | 70 | 25 | 1.65 | 3.27 | 4.86 | 6.43 | 7.97 | 12.5 |

Snorlax Lv106 vs Lv106 Mega: ~6.73%, ~14.9 expected defeats; ~34 attempts for 90% cumulative chance.

## QA and next steps

- Test actual packed source rates, wild level monotonicity, Ball ranking, cap, Catcher/Safari, Shiny parity, eligibility (legend/fossil before inventory/corpse), invalid rate, boundary RNG, party/PC/save and Master ownership.
- Run existing full logic/browser/native pipeline for exact candidate commit; verify in physical Android/handheld and actual-host Web. Compare gold income and Ball price before considering pity/price tuning.
- Candidate numbers are tuning decisions, not original-source data. No production publish, main merge, tag or auto-update feed change in this audit.

## 2026-12-08 — approved Build 17 catch/cave candidate

Owner approved the offline catch curve and requested coverage of all Pokémon. Integrated the two exact files from cave visibility PR #56 (c1b5642), on top of PR #57 (4e905d2), in release/build17-catch-cave-candidate-20261208. The original table contains 250 rates, covering 150 Kanto and 100 Johto entries; Farfetch'd is missing. The candidate adds a deliberately chosen offline fallback of 45 for the canonical #83 only, without modifying packed source data. Canonical aliases for Nidoran female/male and Mr. Mime resolve to their original table keys. Both ordinary and direct/rolled Shiny forms resolve their normal base rate. Unknown named event forms do not acquire catch eligibility merely from sharing a Dex ID. Original five Kanto legendary and five fossil exclusions remain, including their Shiny forms and Master Ball. The current Kanto game targets 141 eligible normal species plus the corresponding 141 Shiny variants, with 10 excluded species per form. This does not imply that Johto is implemented/playable simply because its rates exist.

Expanded tests/shiny.cjs to audit 151 real built normal forms and all 151 real built Shiny mappings, seven Ball IDs, blocked species, level curve, Safari/Catcher and all 250 original table entries. It writes test-results/catch-coverage.json when run. Full combined CI/native builds must pass before publication; no deployment is implied by these source commits.
