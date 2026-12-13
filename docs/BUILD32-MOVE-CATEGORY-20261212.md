# Build 32 move class review
Reference: https://github.com/PokeAPI/pokeapi/blob/5787c890a4d0650e4c624bf1d17e5e7286b4500c/data/v2/csv/moves.csv ; corresponding move_damage_classes.csv. 918 unique normalized main-series reference identifiers (390 physical, 259 special, 269 status). Exclude IDs >=10000, unsupported type/class and ambiguous normalized keys; digits are not guessed. The dataset provides facts, not Lua behavior. Explicit spelling aliases only. Reference Surf is special, but the travel command and combat move are distinct; no new combat Surf route claimed. Review separate type/kind conflicts and custom skills. Do not classify by element, distance or sprite. Pilot actual runtime classification for earthquake, vinewhip, tackle, quickattack, irontail, thundershock, watergun, hyperbeam, flamethrower, chargebeam, solarbeam, ancientpower, energyball, blizzard only when the installed source rule, damage kind, reference type and reviewed FX match. Earthquake and Vine Whip now select ATK/DEF despite ranged geometry. Special attacks select SpATK/SpDEF. Psyshock's defensive-stat exception, arbitrary custom moves and all other reference-only skills retain current source behavior pending audit. Nature applied through same shared arithmetic once. Keep original timing, power, cooldown, area masks, damage budget, skill slots and save schema. Audit every installed active/passive/reserve slot, including shiny/forms, writes JSON and CSV. Geometry coefficients not activated here. Browser Nature harness explicitly loads the isolated LAN modules; previously the test accessed absent modules in the ordinary web build. Do not publish or enable new feed until CI passes.
Follow-up: add one exact reviewed category Rock Tomb (rock, physical); special storm geometry framework now also supports physical storm masks. No bulk promotion of other names. Updated counts require installed CI audit.

Add exact reviewed Hydro Cannon (water, special) from pinned class data and the six-pulse BBTK source adapter. Twin Blastoise source geometry overrides stat-driven area only; damage remains special. Muddy Water class and separate helper geometry not promoted in this candidate.

Twister (dragon/special) exact source adapter added to the reviewed class pilot. Its authored sparse damage and art masks are fixed; no new radius scaling.

Flame Wheel and Blaze Kick: exact Fire/physical source category pilot, preserve authored timing and geometry.

Hi Jump Kick (original name alias highjumpkick): exact Fighting/physical source pilot, variable target sequence; no area widening.

Jump Kick: exact Fighting/physical pilot. Preserve distance power, delayed collision-safe landing and original sprite; no arbitrary radius scaling.

Extreme Speed (Normal) and Bonemerang (Ground) exact source-reviewed physical pilots; distance-weighted single hit/delayed displacement and fixed two-hit target sequence respectively.

Bone Rush (Ground) and Fury Attack (Normal) exact physical source pilots. Separate existing special adapter and source variable branch; one total launch budget with original relative hit weights.

Wrap and Bind: Normal/physical exact installed source pilot, variable delayed target hits with per-positive-hit root; no area scaling.

Pin Missile (Bug), Spike Cannon (Normal), Rolling Kick (Fighting) physical; Petal Dance (Grass) special. Exact reviewed shoot-area source pilots; keep native sparse directional/radial masks until authored geometry variants are reviewed.

Night Daze (Dark) and Discharge (Electric) special source pilots. Fury Attack runtime uses explicit Normal/physical source target element, not conflicting XML classification; raw metadata unchanged. No new area scaling until reviewed source variants exist.

Venoshock Poison special and Magnet Bomb Steel physical exact source pilots. Keep authored standard mask; no new scaled geometry until review.

Aurora Beam Ice special and Zap Cannon Electric special: exact original directional area and status helper pilots. Shoot-area passives retain the already reviewed active move class.

Poison Sting Poison physical, Acid Poison special, Ember Fire special, Signal Beam Bug special, Earth Power Ground special; exact source pilot. Retain source shapes and current PvE bounded fallback status policy rather than inventing Lua status effects.

Bug Bite/Bite/Slash/Drill Peck/Headbutt physical; Shadow Ball/Psychic special. Exact parser plans are eligible for category pilot only when their original source shape and type match. Acid retains existing recipe-driven poison fallback.

Mud Shot, Mud Slap, Mud Bomb and Sludge Bomb special; Poison Fang physical. Exact installed original source plans and helper gates, including copied parser metadata.
