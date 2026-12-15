# Build 33 — continued shared skill coverage

Owner continuation: develop missing LAN/offline AI skills in parallel with Build 32 publication. Branch from exact QA-approved gameplay checkpoint `57c72f7f1bb9f0ef84395f8c0f7270ccf2c5a6ea`; do not mutate Build32 candidate `898a79c5af7e6b28192ab4903aad63dada6cccc7`, assets, map, native update channel or save schema.

First narrow wave: Sky Uppercut uses existing reviewed single-target source art (magic 153, projectile 27), fighting physical ATK class and existing deterministic immediate damage handler. Admit only exact original reviewed metadata with no status, recoil, drain or self-destruction. Both LAN and offline AI use the same handler. Extend existing priority-direct logic/browser regressions with source art, exact installed slot audit, damage, line-of-sight, cooldown and deterministic replay checks. This is a new candidate, QA pending; do not count installed coverage until CI passes. Ditto Transform requires a deterministic battle-local copied-form state, no persistent World state or shiny double bonus; legendary learnsets need actual source definitions or explicit owner design.

## CI #546 verified checkpoint and PvE exception

- Commit `fe2ab19fd1552ed33c167409c534dee9bc60f4c2`: Node and browser PASS; 1456/1750 active and 609/780 passive slots supported by LAN/AI; all 189 referenced art sheets passed.
- PvE: 778/780 slots enabled; the entire 778/778 source-registered eligible roster is enabled. Remaining two slots are Frost Breath on Jynx and Shiny Jynx (base index 6); the archived Jynx XML has no Frost Breath attack registration. No invented XML registration, probability or cooldown. Keep those slots excluded unless the owner explicitly defines a new offline trigger. Do not report 780/780.
- Next candidate: allow the four exact registered passive spell pins Rock Tomb, Blizzard, Earthquake and Twister to enter their existing shared active engines. Storm and quake use the same individual geometry tiers for active and passive. Preserve all other source restrictions, save state and publication boundaries. QA pending.

## Integrated batch, 2026-12-15
- #550 verified Node + browser: 1554/1750 active, 637/780 passive, 339 unsupported shared slots, 189/189 art sheets. #551 failed Smoke Screen's bound metadata assertion; include `sourceStatusSeconds:5` in its exact selector.
- Owner requested larger batches rather than four moves per conversation. Continue on this integration branch, one aggregate test suite and one CI per substantial coherent batch.
- Added 16 source-reviewed candidates: Guillotine, Dragon Claw, Bone Club, Hyper Fang, Sonicboom, Stick Throw, Leaf Blade, Gunk Shot, Ice Shards, Egg Bomb, Bullet Punch, Electro Ball, Leaf Storm, Fury Attack passive, Volt Tackle, plus Softboiled. (16 move names; only installed registered slots count.) Source Guillotine is ordinary damage rather than OHKO; Volt Tackle has no source recoil; Leaf Blade offset art and Electro Ball caster-only art match archived Lua. Softboiled uses established 35% offline heal, source art 139.
- Focus/Miracle Eye/Dark Accurate/Reflect and Metronome need their own fully shared state/consumption or branching implementation. No dummy completion. No public deployment. QA pending.
