# Character selection and original item depots — 2026-12-03

The owner requested a private character conversion, full map for that character
only, a startup chooser showing name/sex/level, and item storage at the red
pedestals. They subsequently authorized publishing this tested batch to the
existing Web URL. This does not authorize merging Git main or a release bump.

## Character saves

The existing `pokebbtk-standalone-v001` key remains the active save1 payload.
The separate `pokebbtk-standalone-v001-characters-v1` registry archives up to eight
independent save1 characters. An existing save becomes the legacy character;
importing a JSON archives the previous character rather than overwriting it.
The startup chooser pauses gameplay and shows name, sex and trainer level. Its
JSON button imports a character; Settings can reopen the chooser.

Switching writes both entries with rollback on storage failure, then reloads to
discard character-specific transient world/target/cache state. The unload-save
handler is suppressed for that transition so it cannot overwrite the newly
selected character. Normal JSON export contains only the current character.
Exploration, team, inventory, Pokemon PC and item depot remain inside each save.
The chooser does not grant map visibility, Pokemon or quest rewards globally.

Existing gameplay browser suites explicitly click the current character through
`tests/gameplay-browser.cjs`; the chooser suite uses plain Playwright and tests
the actual startup flow, touch, pause, Escape, imports, switching, reload, map
isolation, separate browser storage and quota rollback.

## Red item depots

The original container inventory identifies51 placements of SID2589 (`poke
depot`, client3497), including four red terminals upstairs at Oak. The compact
placement metadata is `assets/depot-places-036.json`. It retains the source map
fingerprint and does not import new art. Runtime checks both fingerprint and
native art at the exact tile before allowing access, with same-floor distance
and line-of-sight checks on every transaction. Source collision is unchanged.

Clicking a red terminal navigates to an accessible nearby tile and opens the
item vault; a nearby contextual button and E interaction also expose it. The
actual computers continue to open Pokemon PC. Item storage is a shared vault
within one character, implemented as `story.itemDepot`, an explicit offline
adapter rather than the original server depot/account/container engine.

Deposit/withdraw uses actual quantities and counts, rejects remote/invalid/
overdraw/overflow operations, protects the equipped bag, and transfers source
Pokeball ownership counts without granting sale rights. It never moves Pokemon
between party and PC. Tests use a legal Oak approach fixture, touch both flows,
check original collision/PC separation and verify save1 reload. Physical-phone
testing is not claimed.

## Private owner conversion

The owner explicitly authorized reading their selected account's gameplay data.
The one-off converter uses a read-only/query-only SQLite connection and selects
that account by name; it does not request passwords or read other account rows.
Only allowlisted trainer/gameplay columns, items, Pokemon and supported storage
fields are exported. Original database contents are not changed.

The private save and conversion report live outside the repository and outside
`dist`; neither is committed, uploaded as a Web asset or included in CI artifacts.
Full exploration is encoded only in that save. Existing source flight-capable
Pokemon are retained rather than gifting an extra Pokemon. An airborne original
save is landed on a validated nearby ground tile for the offline import.

Pokemon EXP is mapped by the within-level fraction into the offline threshold,
preserving levels. Species missing from the source EXP-rate lists keep their
level but start the offline within-level EXP at zero; their original EXP is
recorded in the private conversion report. Transient online timers, account
identifiers, permissions and login fields are not imported.

See `GYM-GEOGRAPHY-RECHECK-036.md` for the separate Gym/Fuchsia source audit.


Owner correction2026-12-04: depot and bag grids share the same exclusion of evolution items and rope. These remain real inventory entries for character tools and Pokemon evolution, but cannot be newly deposited. A conditional recovery action retrieves legacy depot holdings through ordinary range/count-guarded withdrawals; full stacks remain untouched until room is available. No item is silently removed. tests/depot-tools-browser.cjs verifies both inventories, count conservation, ordinary medicine, character rope usability and save1 reload.


Owner equipment follow-up2026-12-04: the trainer has a real52x52 native-sprite bag slot matching the other three redesigned tool icons. Equipping consumes one held bag; replacing discards old equipment without touching other contents. Save1 legacy worn/inventory duplication migrates once; extra unworn copies remain inventory/depot items. Depot header and transfer controls now remain inside bounded flex panels. Runtime 9d0aba05f3e3beebeda72c2256478456bd30264d passed exact-commit CI160 (47172802154), local npm test/full browser suite and focused52x52 portrait390x844/landscape844x390/small568x320 checks. Published to the owner-authorized existing URL as Production00ec0692 (https://00ec0692.bbtk-web.pages.dev/). All23 public file hashes match the local build. Actual-host portrait/landscape equipment, consumption/replacement/legacy reload, hidden-tool recovery and Mark/Heather commerce checks passed with zero page errors. Physical phones were not tested. Git main/version/tag remain unchanged; capacity/acquisition rebalance stays deferred to Cloud.
