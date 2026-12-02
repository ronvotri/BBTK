# Original world clock evidence — 0.1.36 candidate

Current owner-requested map/HUD follow-up: [MAP-CLOCK-036.md](MAP-CLOCK-036.md) adds display-only floor names and an HH:mm badge with optional save1 reference-cycle phase. Historical "no save change" notes below describe earlier checkpoints. Original engine schedule remains unverified; lighting is still opt-in.

## Confirmed and unknown

Original 050-function.lua references getWorldTime() in getTibiaTime(); order.lua uses doSetCreatureLight(poke, 8, 215, -1). The source archives retain Lua/XML/GLSL/texture data, not a certified complete original engine. No evidence yet establishes the exact BBTK game-day duration, initial minute, dawn/dusk transitions, world-light level/color, pause behavior, spawn/quest day-night rules, or custom overrides. Time Maker progression is separate from the world clock.

Historical OpenTibia/TFS code provides an example architecture (Game::checkLight, lightHour, lightHourDelta, SUNRISE/SUNSET and LIGHT_LEVEL constants; see https://otland.net/threads/night-and-day-in-tibia.152372/ and https://otland.net/threads/day-night-time.263646/). These are reference examples, NOT confirmed values for the original BBTK server. Do not silently import their settings.

## New audit

Run `npm run audit:world-clock` (also included in npm test). Scans original-library, source-spells, packed gameplay scripts and packed NPC source with per-file provenance and checksum verification where original checksums exist. Records direct world-time/light APIs, related day/night/condition identifiers, and separate wall-clock API counts. Writes test-results/world-clock-source-audit.json and bounded prioritized context in CI logs. Lexical matches may include comments, strings or indirect helpers; manually review before binding. Same source path in separate packs is retained rather than treated as independent evidence. No new browser payload.

## Local source acquisition for Codex

If available in the owner's original game source, inspect only relevant non-secret portions of game.cpp/game.h (Game::checkLight, getWorldLightInfo, lightHourDelta and initialization), luascript.cpp (getWorldTime and doSetCreatureLight), condition.cpp/h (CONDITION_LIGHT duration/reset), protocolgame.cpp (world/creature light packets), original client lightview/mapview and module registrations, and world-time related global-event scripts/registrations. Record relative path, SHA256, line ranges, literal constants, time unit, state transition behavior, floor overrides and any custom changes. Do not copy credentials, config secrets, database, saves, binaries or entire source trees to public web payload. If code is unavailable, obtain a controlled original runtime observation of game minutes, dawn/dusk duration and Flash lifetime; label observation vs source. Keep reference-only previews distinct from source restoration.

## Verification and scope

CI #87 npm test passed; full browser not yet verified at checkpoint creation. Next CI should produce actual scan counts/context; do not claim them in advance. No gameplay change, save1 change, merge or deploy. Existing 64% cave approximation remains explicitly local. No day-night gating added to Pokémon spawns or quests.

## CI #88 failure and correction

CI #87 npm test passed, browser was cancelled. CI #88 completed the previous logic/graphics suite, then failed only in the new audit at its incorrect base-data NPC lookup. src/world.js prepare assigns data.originalScripts = pack.scripts from the world asset. Correct the input to the actual 31-part world pack with decoded SHA256 verification; require the real Time Maker and Ronny script strings, count actual NPC scripts and retain original scan gates. No runtime changed. The previous audit log independently shows getTibiaTime() reading getWorldTime(), initializing hours=0 and looping while minutes > 60, but does not show the full return expression or world-time producer. Do not infer day duration or fix the original helper boundary until reviewed. New CI pending.

## CI #89 and optional reference preview

CI #89 PASS full logic and browser. Audit: 117 original-library + 283 spell + 157 packed-gameplay + 30 packed-NPC records = 587 (overlap retained); 5 direct and 6 related hits, zero C/C++ files. No actual BBTK scheduler recovered. New audit logs longer helper and related contexts for manual inspection.

Reference only: historical OpenTibia [game.h](https://github.com/opentibia/server/blob/33a81ef95a9b407533e0a7ce48aff12204b4f3b1/src/game.h#L674-L677) and [game.cpp](https://github.com/opentibia/server/blob/33a81ef95a9b407533e0a7ce48aff12204b4f3b1/src/game.cpp#L5057-L5110) at pinned revision; game.h line 55 interval 10000ms, game.cpp 69–77 daycycle 3600 seconds and midpoint initialization. Day/night levels 250/40, reference sunrise/sunset threshold minutes 430/1305, four game minutes per update, 7 light levels per transition step, white palette 215. Independently implemented bounded lookup cycle (360 samples), driven by existing active simulation clock. Modulo wrapping avoids a 1440 endpoint; initial minute 867 never reaches exactly 1440 on its 4-minute lattice. Surface light uses the reference byte level; cave stays local 64%. No copied C++ engine, no claim of exact original BBTK clock, no new spawn/quest gates. Optional choice under existing disabled-by-default lighting preview; current time and phase displayed only while active, reset with simulation clock, no save change. Existing manual values remain, no new GPU work when off. Browser tests cover actual pixel and cave label, unit tests full cycle, wrap, transition bounds, invalid input and manual modes. New CI required.

## CI #90 results

CI #90 PASS full logic/browser, no deployment. Original helper getTibiaTime returns {hours = hours, minutes = minutes}; the strict >60 loop is source behavior (not used to format the reference preview). Six related hits are CONDITION_PARAM_LIGHT_LEVEL=10, CONDITION_PARAM_LIGHT_COLOR=11, CONDITION_LIGHT=256 duplicated in raw and packed copies of 000-constant.lua; no new gameplay gates. No engine scheduler recovered. Optional OpenTibia preview remains distinct.
