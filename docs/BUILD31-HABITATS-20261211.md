# Build 31 — Pokédex: Nơi xuất hiện
Stacked on collector filters 593fcbc. Owner asked to continue gameplay work; this is an independently selected quality-of-life feature, not a newly discovered original quest.
- Read current canonical D.spawns installed by the existing verified world importer, including source-level variants. Group exact same coordinates/tier and derive level ranges from sourceWildRange; no fabricated town/region or spawn changes.
- Locked species reveal no habitat. Discovered species show number of valid source sites, source level range and only already-explored exact sites, six initially with more on demand. Click revalidates canonical location and opens existing floor-specific map marker. No navigation, teleport, fog reveal outside existing player location or new save fields.
- Ditto stays a Safari-disguise guide, fossils stay restoration route, no direct-catch marks for them. Species without verified natural placement get an explicit warning; this is not a full acquisition-route catalogue or guaranteed live encounter list.
- Actual game gates and spawn timers unchanged. Source-only positions are not proof of accessible routes; no quest bypass.
- Pure fixture and built-browser test added; full CI pending. No map/editor/assets, stable release or feed writes.
