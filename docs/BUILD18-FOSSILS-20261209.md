# Build 18 — fossil restoration (2026-12-09)
Owner approved the fossil loot adjustment and continuation with the proposed resurrection service. All five fossil species remain in the source Catch exclusion list. The service is an explicit offline addition, not claimed to be original Lua.
- Existing restored Eltie on the upper floor of Oak's lab is the service NPC; original research dialogue and storage are preserved. No new map, NPC or artwork.
- One fossil 2135 / 2140 / 2177 -> Omanyte / Kabuto / Aerodactyl at Lv.5, immediately and free; no limit. Normal 99%, Shiny 1% when a verified form is installed; use current 10–30 Shiny power. A missing form never becomes a fake Shiny.
- Party capacity and PokéBox use givePokemon; validate real NPC proximity, hours, inventory and mode. Failed grants roll back stock and owned Pokémon. A new optional fossilRestored map in the existing story save v1 records base Dex unlock without fabricating KO counters; old saves retain previous behavior.
- Discovered fossil Dex entries point to Eltie or evolution. Preserve source Ball exclusion and original catch rates.
- Unit regression in tests/shiny.cjs; real built UI touch test in tests/shiny-runtime-browser.cjs. CI pending. Previous loot commit's npm test passed but browser run 48136140348 stopped at practice-browser.cjs reload (null practiceReloadRaw); do not mark full QA or deploy.
