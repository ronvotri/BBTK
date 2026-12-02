# Original Casino machines — unreleased0.1.36

Parent bf0a969 passed CI105 (46900260182); main/package remain0.1.35. Continue draft PR15, no merge/release/deploy.

## Source and corrected behavior

Read-only data/actions/scripts/casino.lua SHA25603fcad3350e26e20c86c22ad6b32fa3a7bcb8f29c30eeaa7e0006b055f2b0df0 is already in assets/content.json.gz.b64. No new raw source archive or generated sprite is shipped. Previously the adapter wagered one2157 Coin and used a single100-value roll with invented prizes. It now uses the reviewed source action: nine independent1–8 rolls form a3×3 board, eight winning lines (three rows, three columns, two diagonals), multipliers2.5/5/10 for symbols1–4/5–6/7–8. Multiple lines sum, as in Lua; all eight Mew lines pay800000. This does not alter combat, captures, NPC exchange prices, or wild density.

The executable stake is10000, despite the stale original sentence saying100. Retain the numeric source value and display10000; do not silently use the sentence's price. Source action uses an older slot10 coin-case description; the existing offline2157 Casino Coin stack is the local account adapter. NPC denomination items and the old case equipment are not claimed to be identical inventories. Failed local attempts do not advance RNG or debit coins; successful boards consume exactly nine rolls. This preflight safety differs from original Lua's nine rolls before checking funds.

Three row receipts arrive at500/1000/1500ms and the result at1700ms of active world.clock. No wall timers, fake loading delay, extra combat FX or invented animation frames. Existing native3719/3718 artwork shows upright/down lever; another manual interaction resets it. Resetting the lever does not cancel the pending wager. Only one pending wager is allowed across all machines. Actual floor/range/token, battle and travel checks remain. All18 source machine instances are covered, including their real legal approach tiles. UI receipts are normal local event messages.

## Save and transaction safety

Optional save1 story.casinoSpin stores a bounded nine-symbol board, paid10000 stake, remaining simulation time, emitted row count and machine key. Payout is always recomputed from the board; an imported payout field cannot mint arbitrary coins. Fractional RAF time is retained, including across reload; requiring integer remaining time would lose an active wager after its first fractional frame. No countdown runs while gameplay is paused or the app is closed.

Settlement deletes the pending record and clears60005 before adding the prize exactly once. If the2157 stack has no room, the earned result stays in escrow until room becomes available, including after JSON reload. Invalid pending data never grants a prize; an old unbacked60005 busy flag is cleared. This persistent local escrow is an offline safety adapter, not a source server persistence claim. Valid schema1 saves without these optional fields stay valid. Existing party/PC, wallet and item stock are not rerolled.

Optional story.casinoLevers is capped at64 entries. The tile overlay only operates on an actual original or player-placed machine and preserves the tile's original collision flags. It does not mutate shared chunk data or use editMap to remove source blockers.

## Verification

- tests/casino.cjs checks exact stake/timings/lines, all multiplier tiers,18 placed machines, genuine lever assets, source-drift rejection and bounded pending data.
- tests/casino-browser.cjs executes the entire original Lua as an independent oracle for72 boards (all eight uniform jackpots plus64 deterministic varied boards), comparing payout, nine rolls, lever and callback timings.115 checks cover all18 real placements, underfunded/exact bets, reset/busy/concurrency, no early payout, JSON reload, single settlement, losing boards, stale/remote refusal, overflow escrow and fractional16.25ms frames. Existing native artwork decodes and is drawn through the actual world renderer.
- The wide-touch services fixture now re-establishes a legal actual Oak approach after its separate300ms joystick test: real RAF scheduling can move one or two tiles and make a different quest NPC nearest. The .questOffer assertion remains strict; no production interaction condition is relaxed.

Full integrated results and exact-head CI belong to HANDOFF/PR15. This is not a physical-phone or new30-minute endurance certification. Remaining missing source placements/outfit unlocks/engine behavior remain explicitly open.

Full integrated npm test and npm run test:browser passed locally in headless Edge, together with controlled0.1.30 JSON/save/service-worker upgrade and reload. Latest exact-head CI must be checked on PR15; no merge/deploy/version authorization.
