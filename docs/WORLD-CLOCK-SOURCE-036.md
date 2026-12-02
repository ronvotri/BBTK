# Original world clock evidence — 0.1.36 candidate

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
