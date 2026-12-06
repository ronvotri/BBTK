# Basic-attack hit feedback — 2026-12-06

Base: 5f9f184b266e9a07d74d17197b1b36efc252cc77 (integration/cloud-gameplay-036-20261204). Independent Cloud candidate; no map, native updater, main/version/tag or public deployment changes.

Core wild basic attacks previously displayed the nominal hit even when the recipient API reduced or intercepted it. They also repeated a companion KO notification on subsequent trainer hits when the companion was already fainted. Now the popup uses the actual HP delta (rounded to two decimal places), and zero damage produces no red popup on the companion. KO handling is gated on the companion being summoned before the hit. Trainer blackout and damage rules remain unchanged. No changes to rates, buffs, source AI, HP formula or save1.

Validation: isolated execution of the exact fetched World.tick with deterministic recipient fixtures reproduced the baseline mismatch and passed all five revised scenarios (reduction, zero, fatal remaining HP, subsequent trainer hit, trainer blackout). Added the same regressions to tests/core.cjs. Full npm test/browser/CI and physical device tests are not yet verified. No private save/source map files involved.
