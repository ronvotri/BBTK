# Source unique ownership — candidate 0.1.36

The original `isUniqueItem` tests attribute presence; `isDropableItem` excludes both active locks and unique items. Time Maker's stage8/level250 reward explicitly marks its Master Ball unique. The original ball action carries that mark to a successful catch in all three party/mail paths. Heather checks `isDropableItem` before buying. The offline adapter previously discarded the granted ball's ownership attribute and did not retain it through capture/reload.

## Restored behavior

- Preserve only explicit source ownership tags on Pokémon. Existing untagged saves/startup remain unchanged; save schema1 and JSON import/export remain.
- Track actual source-granted tagged balls within the existing item inventory. Time Maker's reward remains one earned Master Ball at its unchanged gate. No extra item, chance or reward is granted.
- Spend tagged charges first when a stack also contains ordinary balls. The bag explains the tagged count. An invalid/living-target throw spends neither kind; a failed valid throw spends one tagged charge without granting a Pokémon. A successful throw carries the mark to the new party/PC member.
- Retain tags through reload, PC deposit/withdraw and transformations. Heather refuses marked Pokémon, while normal Pokémon remain sellable; show the restriction in owned information. Source Lua item APIs recognize both lock and unique guards.
- Validate imported ball tags against actual stock/type/count/owner. Discard malformed tags during world restoration so later ordinary inventory gains cannot reactivate phantom ownership. Do not import online accounts/GUIDs or database records.

## Validation

`tests/source-ownership-browser.cjs` exercises the real source Time Maker reward, manual KO capture/failure/living-target guard, mixed stacks, seventh catch to PC, deposit/withdraw, full-save preservation on sale refusal and legacy/malformed imports. 91 focused checks also replay all nine source-backed Kanto Champion conversions and retain their ownership/stats through reload. The Hitmontop row remains outside the current Kanto scope. Five oracle cases run the complete original `isUniqueItem` Lua helper, including false/zero attribute presence. Portrait/landscape bounds and actual restriction UI are checked. Full-suite/CI/publication evidence is added after verification.

The 24 missing quest wardrobe writers, unknown chest placements, unavailable engine/audio/frames and other documented source limits remain separate. This is not a full original-server inventory engine port.

## Verified publication

Runtime `502afac709de8dec32323cc4495f19eeac1215c3` passed final full local `npm test`/`npm run test:browser` and exact-head [CI129](https://github.com/ronvotri/BBTK/actions/runs/47004935229). Production `2f0c182a` serves the owner-authorized old URL. All91 focused checks also pass on that host;23 public file hashes match, save1 reload/animation/8 HM destinations/mobile bounds/offline reload pass with zero page errors. Source hashes and native UI were checked. See `generated/source-ownership-validation-036.json`. Main remains unchanged; no tag/version bump/new artwork or database import.
