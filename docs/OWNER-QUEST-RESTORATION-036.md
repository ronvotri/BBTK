# Owner-confirmed Venom and full-GYM outfit --2026-12-03

## Venom identification and web binding

The owner identified the Poison cave reached by descending west of the remembered Cerulean area. A source-spawn comparison singled out the existing empty chest at1273,964,9 (SID1748), near Muk, Arbok, Weezing and Parasect. The owner was shown the actual map screenshot with that chest circled and replied "Đúng rương này". This supersedes the earlier unresolved-location status while preserving the fact that the supplied OTBM has no UID55003.

`src/map-chests.js` supplies a web-only binding for that existing item. It requires the unchanged full source-map SHA256, original inventory row/SID and live native art. Existing registered actions keep priority. Wrong map fingerprint stays an empty container; absent art/stale token/range/floor cannot claim. Uses the canonical live reference rather than caller-supplied UID data. No original map or source pack is edited, and no new object or loot is invented.

The existing `quest/venom.lua` adapter supplies the actual rules: active-member level31 or greater (the established offline trainer-level adapter),30x2160,20000 trainer XP, storage55003 once, trainer/companion home return. Capacity/invalid destination/failure must preserve the claim; concurrent use grants once. Old storage55003 remains honored and old empty inspections do not block the restored reward. UID1000 remains unsupported/unplaced.

The route from the source Poison landmark1167,968,7 was walked through two existing descent actions:1164,966,7 ->1164,966,8, then1189,968,8 ->1189,968,9.111 movement steps,17 immediately successful casts and11 defeated blockers reached the actual chest and returned home after the source reward. No forced damage or endpoint relocation. One initial Poison-area placement, level100 team and supplies are explicit fixtures; the clock is accelerated, not a fresh-player or physical-phone claim. See `generated/owner-venom-walk-036.json` and `tests/venom-route-browser.cjs`.

![Existing chest shown to and confirmed by owner before binding](previews/venom-owner-confirmed-036.png)

## Bậc Thầy Pokemon outfit -- owner's new rule

The owner explicitly requested the Pokemon Master costume after collecting all Gym badges. Outfit/storage132 uses the current nonempty, unique, validated `sourceRules.badges` registry: four source-backed badges, not eight invented leaders. Receiving the last badge unlocks132 once without automatically equipping it. The wardrobe shows badge progress until eligible. Both original sex variants can be selected normally. Legacy save1 with all badges is recognized and persists the entitlement on save/equip; no schema/key reset, money cost or other outfit grant. Existing explicit ownership remains valid.

This is an owner-designed rule, not a newly discovered original storage132 writer. Travel/Gym equip restrictions, free/sold outfit gates and all other locked costumes remain unchanged. Future registry additions change what counts as all badges; already granted ownership persists.

![Explicit wardrobe equip after the last-badge reward fixture](previews/gym-master-owner-rule-036.png)

## Other owner recollections and source status

- Clan names belong to rank1 -> rank5 progression, described by the owner as difficult and expensive. Exact local rank tasks/costs/award calls are still unavailable; a different public clan helper is not substituted.
- Rocket membership/quests are recalled below the casino. No matching local unlock chain for110 has been verified.
- Collector is recalled as capture-species milestones, possibly135. This is provisional; total captures and defeated-dex entries are not silently substituted for distinct captured species.
- Witch/Dracula and Cat/Skull are recalled as Halloween cosplay; the owner identifies137 as wedding clothes. No free/event/date grants are introduced without the missing conditions.
- The owner's Hitmonchan/Hitmonlee tower memory is uncertain. Actual local `quests.xml` Athena stage8 says Tyrogue after Nicholas/Aaron/Giant/Anthony/Kiyo/Chuck Norris. That existing reward is retained. `000.lua`'s named Elite Hitmonlee item is not evidence of a random tower award.

## Validation

Focused actual-map tests pass level/capacity/home/concurrent/duplicate/reload guards and preservation of the other empty containers. Focused actual-touch wardrobe tests pass0/4,3/4,the real last-badge award branch triggered by a completed-battle fixture, explicit male/female equip, unchanged clan lock, save1 reload and portrait bounds. Logic tests cover old-save entitlement, empty/duplicate/invalid badge registries and no automatic equip/replayed notification. Full local npm test and npm run test:browser PASS. Both updated source audit tools also PASS. Exact-head GitHub CI is checked on PR15 after push; no merge, version/tag or deployment.

## Bride/groom label correction

The owner's screenshot exposed a generic male entry name being reused for a female preview. UI card text and canvas accessible names now follow the current sex selection; wedding female965 is Cô Dâu and male964 is Chú Rể. Other gendered costume labels use the same rule. This changes names only, not original sprites or unlock conditions. Focused touch tests check both names, preview save isolation, still-locked wedding ownership and explicit equip of both original looks from an owned QA fixture.

![Female wedding preview with corrected label](previews/wedding-name-fix-036.png)
