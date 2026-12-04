# Restoration completion ledger — unreleased0.1.36

Latest owner follow-up: [Venom and full-GYM outfit](OWNER-QUEST-RESTORATION-036.md). Existing chest1273,964,9 is now owner-confirmed Venom through a web-only binding; original OTBM still lacks UID55003. Outfit132 has the owner's all-current-Gym-badges rule; original writer remains unverified. Earlier blocked statements below describe source/history, not the new runtime status.

The owner requested consecutive completion work rather than ending after each small checkpoint. This ledger supersedes historical42/32 pending-skill statements. It distinguishes available original content, implemented offline behavior and facts that this source revision cannot establish. Continue PR15 only; main/version0.1.35 stay unchanged until explicit owner release approval.

## Measured source and runtime coverage

| Group | Current evidence / result |
| --- | --- |
| Original art inventory | All61977 SPR slots archived losslessly in61 PNG atlases; complete DAT indices:10171 items,1078 looks,203 magic effects,37 distance projectiles. Raw reference is excluded from Web. |
| Move bindings | Current audit265/265 mapped, projectilePending0/helperPending0;206/210 active names under the current owner slot rules in that inventory, plus three separately archived external active adapters and the custom Transform adapter. These are different denominators, not a percentage of all gameplay or exact server equivalence. |
| Art in gameplay | Original native effect/projectile/outfit adapters, action-local timing, source look changes, collisions, one balanced multi-hit budget and one KO reward. See existing source-parity, healing/sleep, support, beam, area and restoration tests. |
| Furniture/NPC movement | Real aquarium13-frame cycle; placed native SID→CID lookup repaired.278 runtime item entries decode/draw, source-configured NPC walking/idle rules and cache bounds retained. |
| Registered action source |210 bindings/53 exact Lua scripts,27 nested, no missing registrations. Runtime adapters and source exceptions are listed in registered-action-status-036.json. Source availability alone is not complete action parity. |
| Chests | Entire OTBM/container scan:1812 original root containers,9 chests,7 UID registrations,5 real registered quest placements. All actual rewards/gates and empty-container interactions checked; no invented loot. |
| NPC rewards/transactions | Original numeric prices/gates, item-specific Pokémon gender/level/personal-roll helpers, party/PC overflow, identity/proximity/quote checks and rollback. Pro Box15 source rolls/typed queue/level30, Casino3×3/eight-line board/native source timings/save escrow. |
| Map/movement | Original collisions, coastline rendering checks, source snow/plates/Valley/door gates, explicit Surf/Fly/Ride/dive and mobile controls. Source movement counts use a strict full-map parser, not guesses from screenshots. |
| Recovery/travel |8 direct source matches plus the explicitly source-proven City2 repair register9 verified town temples by ID;8 !tp destinations exposed through Other. Known source-coordinate mismatches and bounded landing adapters are explicit in MOVEMENTS-036.md. |
| UI/save | Owner's current light/type-accent UI, animated owned-info portrait, original skill icons, party levels, circular ground target, map fog/60% opacity/plain town text/service icons, map-only Mặt đất/Lầu/Hầm and persistent minimap clock. Save1/import/export/manual KO capture/mobile target retention retained. |
| Wardrobe |44 original pairs/source storage gates, real four-channel masks/palette, available layered sprites. No fabricated addons or quest entitlements. |
| Lighting/shaders | Recovered source registration for four map/outfit shaders/two Rainbow texture bindings. Verified optional previews/source point-light metadata/Flash priority; reference clock remains explicitly optional/reference. |

## Source limitations and deliberate boundaries

| Remaining item | Why it is not silently marked complete |
| --- | --- |
| Venom UID55003 / UID1000 placement | Both UIDs are absent in the original OTBM. Venom now works through the owner-confirmed web binding at1273,964,9; UID1000 remains unplaced and lacks complete Pokemon reward attributes. No Hitmonlee/Hitmonchan prize is invented. |
|18 clan-named +6 other wardrobe pairs |24 original award writers remain unverified. Outfit132 follows the owner-approved full-current-Gym adapter; the other23 stay locked. Generic storage/admin commands are not a legitimate mission chain. |
|City2/Coliseum heal table | City2 is now repaired by an exact source NPC/machine/temple alias; see ONLINE-RECOVERY-036.md. Coliseum still has no source town row and is not given a guessed entitlement. |
|Source engine | C++ lightview/mapview/day-night/condition/Lua-binding source is absent. GLSL/Lua assets do not establish exact engine timing or four-layer shader semantics. No engine behavior is invented and called original. |
|Audio | Only eight bot/chat alarm OGG files were found; no combat soundtrack/cry collection. Alarms are not substituted for game audio. |
|Surf/addon frames |34/38 Surf sets have one frame in the original DAT; all88 wardrobe looks have one Y pattern. These are source limits, not missing extraction. |
|185 unregistered monster XML | Unregistered entries/broken stats/NPC links are not automatically spawned; current scope remains Kanto. |
|Original multiplayer/house/depot engine | Offline local play is required. Arena, selected starter, ownership/PC/equipment/HM and ground-item operations use documented local adapters. No accounts/DB/server processes or original GUID ownership are imported. |
|Physical-device certification | Headless portrait/landscape/rotation/zoom/control/pixel/endurance checks are reproducible, but cannot establish real phone GPU/touch performance. |

These constraints prevent a truthful claim of “100% identical original game.” They are not reasons to skip available source-backed fixes. Refer to HANDOFF.md/CODEX-NEXT.md for exact current commit, CI and final endurance result, and MOVEMENTS-036.md for the latest implementation and test boundaries.

## NPC source completion follow-up —2026-12-03

All31 original NPC script files are now explicitly accounted for in `generated/npc-source-coverage-036.json`, with hashes checked against the current read-only source. `NPC-BRANCHES-036.md` records source-supported mastery/lock/nickname/coin paths and all20 furniture/nine stone offers, with307 focused actual-host checks and full local/CI126 validation. Source Mew bag/native previews and Hugh/Rikando services were restored in the preceding checkpoint. Rental/source-only greetings, missing Bill reward pools, unknown outfit unlock writers and Helix helper/team are identified honestly; these are not silently marked equivalent to the original server.

## Explicit source ownership follow-up —2026-12-03

The source Time Maker unique Master Ball mark is now carried through manual KO capture, party/PC and save1; Heather honors the original unique non-sale rule.91 focused actual-host checks include9 Kanto Champion conversions and5 complete-Lua presence oracle cases. Old untagged saves remain untouched; mixed item stacks spend marked charges first as an explicit offline adapter. Full local/CI129/live proof: `SOURCE-OWNERSHIP-036.md`. Online GUID/account and full inventory engine parity are not claimed.

Clan/chest research follow-up: [CLAN-CHEST-RESEARCH-036.md](CLAN-CHEST-RESEARCH-036.md) distinguishes title origin from actual BBTK entitlement, and rejects a public UID3551 Venom script with different rewards. Original gates and missing-placement status remain unchanged.
