# Source snapshots, rain phases and native projectiles — 0.1.26

Reviewed directly in packed actions/scripts/moves.lua: Seed Bomb (line1480), Rain Dance and Water Sport; tests retain the literal source block and original area_3x3. The current original damage formula/coefficients are not copied as server strength.

| Move | Source timing/scope | Offline behavior |
| --- | --- | --- |
| Seed Bomb | Acquire enemy identities at launch in area_3x3, callback400ms. Random first/second rain visual waves at0–250 and300–550ms; magic176 at200+time/500+time; projectile0. Source callback incorrectly damages current getCreatureTarget instead of its captured argument. | Original acquired actors only, one hit each/max8. One balanced budget per opponent; random life roll1/2 gives half/full budget. Total healing across a cast is10–20% of max HP, split by planned target count and awarded only on a real landed hit. No new entrant/current-target substitution, dead/invalid targets give no heal/extra KO. |
| Water Sport | Launch snapshot enemies, hit250ms; outgoing projectile1 to pos−10, then return at200ms, tile magic173 at250ms, target174. | Same scope/timing and native visual directions, one offline hit per acquired actor. No generic support/weather buff. |
| Rain Dance | i=0..random(5,8),800ms interval; each phase uses current caster area_3x3.80% rain cells, projectile1 at random0–250ms, magic166 at200+time. |6–9 live phases, current occupancy, one total balanced budget split across all planned phases per opponent, max8 distinct opponents. Late entry earns only remaining shares; no weather multiplier or multiplied multi-hit damage. |

## Source safety and native renderer

Original source Seed Bomb heals10–20% maxHP per acquired enemy, potentially above100% per cast, and redirects every callback to the current target. Offline deliberately bounds the total and preserves each captured identity. Focus increases the normal offline damage budget once; it does not multiply source healing. Grass resistance remains resistance, and invalid/dead hits do not heal. Water/Rain can hit a live caster-centered region, preserving safe/LOS/range/floor/farm/encounter/Shiny rules and old save/Other behavior.

The native projectile pack is now content-hashed/precache-loaded alongside item/outfit packs. All37 source sprite entries are available, **only these3 reviewed rules currently emit them** (IDs0/1). Lua0 is a valid category3 projectile, unrelated to magic0/capture effects. No generic magic/capture substitute. Direction selects original3×3 patterns with8 octants; phase0 and linear travel use upstream [OTClient missile.cpp](https://github.com/edubart/otclient/blob/master/src/client/missile.cpp) compatibility duration150×sqrt(tile distance), with a minimal1ms zero-length lifetime. This is a client compatibility fallback, not encoded server damage timing. Visual travel never delays or adds damage.

Projectiles use world.clock, at most96 transient entries, original cast context and birth/expiry; delayed shots do not draw early. Caster/member/form/recall/KO/floor/safe/travel/auto-Shiny invalidation reuses the existing timeline guards. Scene images use the bounded native-world sheet/crop caches. No timers or projectile state in save.

## Validation and limits

Deterministic tests cover real active owners (Exeggutor/Golduck/Lapras), original area declarations and250/400ms hits, target replacement/new entrants, caster recall/floor, one heal budget across8 enemies, exact6–9 rain phases and bounded damage, live-origin movement, wild casts, unselected Shiny and no repeated KO reward. Native projectile0/1 decode/draw and delayed birth/lock are tested through actual browser casts. Existing full logic/browser/offline/mobile/splash/Other/capture suites remain required. Physical-device testing pending.

Mapping218/264, remaining46; active189/212.3 source rules have verified native projectile rendering;75 older projectile-rule gaps and76 helper-rule gaps remain.37 art files are not37 restored rules or full gameplay parity. Continue with support helpers and the complete pending inventory. Source investigation shows Emergency Call uses10001–10007 status storages while move cooldowns use41000+index; correct the old handoff cooldown-reset interpretation before implementation.
