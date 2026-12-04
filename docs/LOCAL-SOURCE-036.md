# Local source continuation — candidate 0.1.36, 2026-12-02

Continue `feature/quest-chest-town-return-036`, draft PR15. Released main remains0.1.35. No version bump, main merge, tag or Cloudflare deploy is authorized by this checkpoint. Parent53521f09dde4329081b7296fb3419a602dcf29cf passed full CI97 (46868134825). Endurance1 success on345c230 remains a separate immutable30-minute result; it does not certify later code automatically.

## Original Venom map investigation

Read-only scan of `D:/3rd bbtk lvl/data/world/poke.otbm`, SHA256 `dbb51b8fd94ee19023af3ab997d7fe6e369eef158f226c3c476d5cd1c8ccd25c`. The streaming audit visits1,484,333 unescaped OTBM nodes, including all1,153,893 tiles and nested container item nodes. It searches literal serialized AID/UID fields before relying on the exporter's flat-item traversal.

Exactly one original item each has UID55000,55001,55002; their coordinates and IDs match the packed world and actual browser dispatcher tests. No original item node contains an encoded UID/AID55003. This resolves the original-map-vs-export question for this exact map revision: the missing Venom binding is already absent in the source map, rather than only dropped by the exporter. It does not identify a legitimate replacement chest. No map edit, invented location, reward or new NPC was added. Keep Venom runtime logic tested separately and its real-map row blocked.

Reproduce on local source: `python tools/audit-local-source-036.py "D:/3rd bbtk lvl"`. Evidence is in `assets/local-source-036/evidence.json`; tests compare the three placed chest candidates against actual exported map objects. This is reference material excluded from dist/precache.

## Wardrobe and gameplay checks

The local audit covers1,146 Lua/XML files in original data/mods, including dynamic storage/outfit setter candidates. It finds no direct numeric writer for the24 locked quest storages110–132/137. Clan/outfit name searches do not establish an obtainable award chain; generic addon helpers and arbitrary admin storage commands are not unlock evidence. Dynamic aliases and unavailable engine code remain an uncertainty, so the24 outfits stay locked. Shop prices and the separately verified Shiko Rapper reward are unchanged.

Added exhaustive runtime checks for all52 source Kanto level-evolution branches and13 source stone branches: reject below-level/missing-item attempts, accept exact thresholds/costs, retain the reusable source book and save the new form. No evolution formula, level, item cost, Pokémon, balance or density changed. Existing NPC browser evidence tests9 Kanto Champion conversions; the tenth source pair (Hitmontop/Elite Hitmontop) remains blocked instead of expanding scope beyond Kanto.

## Recovered original shader registration

Recovered14 original Lua/module/global-event reference files with raw bytes and SHA256. `OTClient/modules/game_shaders/shaders.otmod` invokes init; game_interface depends on game_shaders. The literal module registers map_default, map_rainbow, outfit_default and outfit_rainbow, with rainbow.png bound only to the two Rainbow programs. `modules/gamelib/creature.lua` provides the original wrapper that assigns outfit.shader and calls setOutfit. Interface setup explicitly resets its map shader.

The build now derives and validates its existing four preview program paths and two texture bindings from this verified registration, retaining exact archived GLSL/PNG hashes. It no longer relies only on a hardcoded unverified program list. Registration provenance is compact metadata; the raw source archive is not loaded by the game. World-clock/shader audits now include the recovered module/global-event records. Preview shaders remain preview-only; no automatic map shader, server entitlement or unused decorative texture binding was invented.

No C/C++ engine source was found under the original OTClient/Client/data/doc directories. The small forgottenserver.rar was listed by filename only: it contains a database, not engine source; it was not extracted/read/copied. No credentials, account data or private config were imported. Original day/night/condition/lightview/mapview implementation remains unavailable; the opt-in OpenTibia reference clock must not be renamed BBTK's original cycle.

## Verification and remaining release gates

Local npm ci, parent full npm test/browser and actual128-source Flash-priority/coincident-light compositor regressions passed with headless Edge. Follow-up local full npm test/browser, source-registration/chest audit, all65 source evolution boundaries, and historical0.1.30 JSON import/reload passed. One-real-minute endurance smoke passed:60005ms wall,55455.1ms game clock,12460 RAF callbacks,6 legal steps,3 casts,122 damage,3 regions,12 samples and reload. These are controlled headless smoke metrics, not a new30-minute or device certification. New branch CI is still required. Do not repeat the30-minute run without a runtime concern; do not attribute the old run's metrics to this head.

No physical Android/iOS testing was performed; ADB was unavailable locally. No phone FPS, total RAM or thermal claim. Unresolved release scope: Venom placement absent in original source,24 legitimate outfit unlock routes, original engine clock/light/shader entitlement and real-device verification. Keep PR draft and ask owner acceptance of a concrete narrower scope before any future release; current request explicitly forbids merge/deploy without approval.
