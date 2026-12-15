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
- Added 16 source-reviewed candidates: Guillotine, Dragon Claw, Bone Club, Hyper Fang, Sonicboom, Stick Throw, Leaf Blade, Gunk Shot, Ice Shards, Egg Bomb, Bullet Punch, Electro Ball, Leaf Storm, Fury Attack passive, Volt Tackle, plus Softboiled. (16 move names; only installed registered slots count.) Source Guillotine is ordinary damage rather than OHKO; Volt Tackle has no source recoil; Leaf Blade offset art and Electro Ball caster-only art match archived Lua. Softboiled uses established 35% offline heal. The learned active has source art 132, the separate pinned registered passive has art 139; preserve both. #553 passed the new integrated Node cases but failed the existing learned-active healing art test; corrected the source-variant distinction rather than weakening the regression.
- Focus/Miracle Eye/Dark Accurate/Reflect and Metronome need their own fully shared state/consumption or branching implementation. No dummy completion. No public deployment. QA pending.

## Checkpoint #555 and next integration, 2026-12-15
- #555 verified Node + browser: 1616/1750 active, 683/780 passive, 231 unsupported slots, 189/189 art sheets. All 20 prior names covered, including four cardinal Bullet Punch passive frames.
- Next shared engine candidates: Reflect, Roost, Wake-Up Slap (active/passive), Lovely Kiss, Dream Eater, Nightmare, Solar Beam passive. Preserve source sleep gates, 35% Roost and 30% Dream Eater max-HP adapter, 20% capped Reflect retaliation, no self-cost or recursive reflection, and 1000ms Solar Beam release. Focus/immune break, Metronome, Charm and remaining complex source states pending. Internal branch only; full QA pending.

## Next shared stateful buff aggregate (candidate)
- Eight pinned source buffs: Focus, Miracle Eye, Dark Accurate, Invisible, Iron Defenses, Furious Legs, Ultimate Champion, Magic Coat.
- Focus is a one-use launch token (also source-supported healing and status duration), immune break is spent on the first landed type-immune hit, and Invisible blocks new hits/statuses without rewriting previous DoT. Deferred attacks retain their exact source actor/type, with no peer-controlled parameters. Passive chance applies only to the original none gate. Iron Defenses uses the reviewed Steelix look 761; Magic Coat shares bounded reflection.
- Full audit and replay tests required before updating verified totals. This candidate is based on #556 and must not cancel its browser run or alter the public branch.

## Area and sequence attack aggregate (candidate)
- Implemented 11 source-reviewed candidates: Thrash, Multi-Kick, Vital Throw, Epicenter, Inferno, Great Love, Egg Rain, Shadow Storm, Silver Wind, Sacred Fire and Bone Slash. Great Love/Vital Throw use the pinned monster-spell rule when registered. Preserve original no-projectile shoot variants; do not invent a projectile ID. First valid shoot impact owns the reviewed status roll; standard ghost storms use source 400ms acquisition. Exact masks, native art IDs and bounded replay coverage remain required.
- Full QA pending, no public release. Do not count the new slots until Node and browser audits pass.

## Support and native area aggregate (candidate)
- Next source-bound candidates: Icy Wind, native Frost Breath, Round, Super Vines, Healarea, Protection, Emergency Call, Power Gem, Acid Armor and Substitute. Native Frost retains the archived Flying damage and 20%/7s freeze instead of the learned Ice shoot; missing Jynx XML registrations remain disabled. Icy Wind's independent cast-time helper uses its own source mask. Healarea heals the caster once (40%, Focus 60%); Protection lasts 7s/15s with Focus; Emergency Call removes only the reviewed statuses/attack bank. Acid Armor and Substitute retain native outfit duration 4.9s and 5s protection; Substitute locks voluntary action/movement. Power Gem uses a compact fixed-origin schedule. No public release or verified coverage increase until aggregate CI passes.

- #558 passed Node, browser rejected both installed Chansey Egg Rain slots. Match PvE runStormPulse's reviewed Ghost element even when the learned label differs; add mismatched-label regression and per-slot diagnostic. The support/area aggregate is integrated on top of the corrected storm adapter for a single full CI. No public changes.

- #559: Node passed all 21 candidate tests including the Egg Rain correction. Browser rejected the two installed native Substitute slots. The learned action has no originalRule; permit only the exact pinned source-owned variant, preserve the original unprotected gate, and add real installed-catalog Node admission coverage for the 21 names. Move the existing browser FX audit to the beginning of test:browser (no tests removed). Verified coverage remains #557 until the full run passes.

- #560: the native Substitute regression passed. The new real-roster Node audit exposed six additional slots: the Node fixture omitted the external Silver Wind source injected by build.mjs, and the installed Bone Slash legacy target=false flag conflicts with its pinned single-target sequence. Use a separate complete-source roster fixture; admit only the exact Bone Slash sequence before the generic AoE rejection. Full browser coverage is still required. No public release.

## Typed sequence and launch-snapshot aggregate (candidate)
- Tri-Attack: three 400/800/1200ms callbacks independently draw Fire/Electric/Ice/Normal and source weight, with per-element budget and one status attempt; registered passive hash pinned. Water Sport and Seed Bomb acquire the opponent at launch and validate identity/range/LOS at 250/400ms. Reviewed cosmetic projectiles remain non-authoritative (Seed Bomb ID zero included). Seed Bomb applies half/full damage and 10/20% max-HP healing only on a landed hit. Add real-roster and browser audits plus deterministic replay/switch-cancellation tests. No increase to verified totals before full CI.

## Live phase aggregate (candidate)
- #561 passed Node and Browser: 2,427/2,530 shared slots (1,670 active + 757 passive); 103 unsupported, 2 of those missing a PvE trigger. The 21-name aggregate added 57 verified slots.
- On top of the typed/snapshot candidate, add Night Slash, Magma Storm, Psyusion, Squishy Licking and Crusher Stomp (19 roster slots in #561 backlog). Use exact live-origin phases, locked cast direction, authored weights and repeat versus single-impact semantics. Large masks emit bounded visual-only chunks, never extra damage. Added real-roster and browser admission checks; no public deployment or coverage claim before CI.
