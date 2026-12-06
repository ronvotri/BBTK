# Source Gym progression and NPC portrait follow-up —2026-12-06

This batch restores verified missing behavior and presentation from the supplied source. It does **not** add guessed Gym teams, extra badges, cities, quest placements or native outfit entitlements. Source files remain read-only; no account/database/private save was read. The remaining RAR was inspected by archive directory metadata only: it contains a database backup, not additional Lua/C++ source; nothing was extracted or read from that database.

## Four native Gym completions

The previous runtime issued a badge but omitted the original completion money and trainer EXP. `data/npc/scripts/gym.lua` defines entry charges; `data/creaturescripts/scripts/gym.lua:onDeath` defines the completion refund/EXP and blank→earned badge transforms. The existing native-money/100 conversion produces:

| Leader | Entry fee | Completion coins | Trainer EXP | Earned / blank badge |
| --- | ---: | ---: | ---: | --- |
| Brock |200|200|200|13504 /13508|
| Koga |500|500|500|13505 /13509|
| Lt. Surge |700|700|700|13506 /13510|
| Erika |1000|1000|1000|13507 /13511|

`gym-progress.js` adds the missing completion grant, once after the actual last opponent; it does not add that trainer reward to Pokémon EXP. A present imported blank is transformed; established Web characters without blanks retain their existing direct badge grant. Existing normalized per-KO coins/Pokémon EXP and combat HP/damage budgets are unchanged offline adapters, not certified native coefficients. No reward is retroactively granted merely because an imported/GM/legacy save already holds a badge.

Save1 receipts make the grant idempotent. A full wallet or failed grant retains the whole completion claim; money/EXP/badge/appearance entitlement/logs roll back together on an injected failure. Claim retry requires the actual source leader and valid proximity/floor. Mandatory badge rewards retain the established protected quest-overflow policy; unrelated items are never deleted. NPC practice/clan trial copies cannot write real Gym receipts or rewards. Partial/empty native lineups cannot claim a full completion reward.

`data/creaturescripts/scripts/login.lua` clears40006 on login. The Web now clears an orphaned imported battle flag when a fresh World loads, without clearing quest stages/items. An interrupted live bout is not silently resumed from a missing Lua session, and its paid entry fee is not refunded. Pending **won** rewards survive reload. The original per-spawn remaining-opponent counter is updated; the existing Lua60-second AFK watcher remains in use, rather than adding a second timer.

Native Gym interaction range is3 tiles: the supplied helper cancels at distance>=4. Existing safe/LOS/floor/collision conditions remain. The existing offline12-tile battle arena bound and source-event scheduling limits are not claimed equivalent to the original engine. The source script's suspicious50012 write targets the dead Pokémon rather than the player; this batch does not invent a player quest increment from that line.

## Journal and NPC UI

The existing journal gains one **Thử thách Hội quán** entry: current badge progress, original roster/levels/fee, source NPC destination, active bout count and pending reward instructions. It can be pinned through the same saved selector. There is still only one compact HUD quest line. The original eight story chapters remain independent; the list has9 entries without a joined clan,10 with the existing clan entry. No new always-visible HUD panel or guessed NPC placement is added.

The pending claim button is shown on the actual source leader. It uses the guarded/idempotent grant, so repeated taps cannot pay twice. Existing native clothing/mastery gates remain:18 clan styles are the documented PXG-reference adapter,132 follows the owner's verified-Gym rule, and the other5 original outfit unlock gates remain unverified. Those adapters are not recovered native outfit writers.

## Native NPC portrait colors

The map already composites NPC appearance masks, but the dialogue used untinted exported PNGs. `npc-portrait-ui.js` now uses the same native base/mask cells, source XML head/body/legs/feet colors and Mark's six established store uniforms. It keeps the original standing frame0/facing2, image scale and pixel art. No animation frames or new art are invented.

All99 **current runtime** NPC portraits were compared with native art:26 colored placements are corrected and73 already-correct base portraits remain pixel-identical. This count includes existing documented offline campaign NPCs; it is not a claim of99 native map placements. Player outfit colors/save1 are unchanged. A64-entry URL cache is bounded, and a stale async mask decode cannot overwrite the next NPC or character's portrait. Existing native Gym portrait art is preserved.

## Test scope and remaining work

Focused tests include the archived source tables, four actual Gym Lua entry conversations and source map approach tiles,13 controlled opponent KOs, exact completion deltas, full-wallet/reload/claim UI, injected post-write failure, native login reset, source AFK callbacks, practice/clan isolation, journal pin/save1, all99 portrait pixels and async portrait switching. Level100/approach positioning/direct KO calls are declared fixtures; they do not certify natural progression difficulty or a full walking route to every Gym. Physical devices are not certified by headless browser tests.

Runtime b9c31687dfdd012d5414052b58c6fabb4fb62765 passed exact-head CI28 (logic/LAN/all77 browser suites), final targeted local/preview/live tests and all23 public asset hashes. Published to https://bbtk-web.pages.dev/ as00a3be54. An isolated old-production cache/save1 survives explicit worker update and offline reload; no private save was used. See HANDOFF/CODEX-NEXT and `generated/gym-npc-validation-036.json` for exact scope. R3 additionally executes Other at its cursor on one press and clicks menu controls, preserving an already-armed field ability. Physical hardware remains unverified.

Still not source-complete: additional Gym/League teams/placements, original Helix helper/team, five remaining costume gates, UID1000's incomplete/unplaced reward, missing original C++/audio/animation frames and owner-editable Cinnabar/map gaps. Existing NPC/practice/clan/Coliseum adapters are distinguished from native source. Current work does not turn those gaps into a “100% original game” claim.
