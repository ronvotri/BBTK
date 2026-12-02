# Registered item actions and Pro Box — unreleased0.1.36

Parent d28911a passed CI106 (46907975041), deployment skipped. Continue draft PR15; main/package stay0.1.35. No merge, version bump or deploy is authorized.

## Recovered original evidence

The original exporter stores Lua from immediate script folders with glob('*.lua'). Nested item/tool/quest/door actions therefore were not available as full source in that browser content pack, although some tables/actions already had handwritten or extracted adapters. Read-only tools/export-item-actions.py now resolves every script registration from original actions.xml and movements.xml:210 bindings,53 unique Lua files,27 nested scripts, zero missing referenced files. Engine function bindings and unregistered Lua are outside this inventory. These counts certify registered-source availability, not parity of every gameplay path.

Source imports are isolated on feature/source-item-actions-036, commit b6ac2120521ef1a9488de82b22335a08e16a5c54 (gameplay cherry-pick50db058). assets/source-item-actions-036/registered-source.json.gz.b64 preserves original registry/script bytes as rawBase64 with per-file hashes; manifest also hashes the entire canonical-LF archive. To inspect in Cloud, base64-decode, gunzip, parse JSON and find files[] by path. Pro Box path is data/actions/scripts/item/pro box.lua. Legacy Vietnamese files should be decoded using the existing assets/legacy-font-map.json/export-content.py decoder; raw bytes remain authoritative. No configs, databases, player saves, accounts or engine binaries are read/copied.

The original Pro Box source is2235 bytes, SHA256cf2993c21434ebb9f80724a9936100dd67f132306fe75a9ac3b7345dcb656308. Runtime only imports1271 bytes of reviewed JSON:15 ordered type/table/pool rows, item2331, level30, effect27. The96225-byte reference archive stays outside Web/precache. No new sprite or frame is invented. The restoration audit now reports this source inventory separately from behavioral coverage and from older overlapping archives.

## Corrected Pro Box flow

Original Lua rolls once for each of15 pools, in literal table order, then selects the requested box type. The former offline adapter rolled only the selected pool, skipped getSexByName and filtered unavailable species, changing the random sequence and potentially the pool weights. The new action follows all15 original rolls and the existing source gift helper order: canonical species gender, doAddStart personal rolls, level30 and one granted member. NPC and Pro Box now share the existing getSexByName/rate parser; the NPC behavior is retained, not duplicated or rerolled.

Canonical lowercase keys intentionally retain the already established NPC compatibility fix: original mixed-case box names would not match the helper's lowercase fixed-sex tables. Porygon/Ditto remain genderless and fixed male/female rules remain intact. Actual-Lua comparisons execute the original box action and helper bodies with the same canonical-name adapter at the doMakePokeBall boundary; they do not claim the original case bug is desirable behavior.

No source pool entry is silently dropped or replaced when unavailable. Unknown type, inconsistent typed queue, missing catalog entry, gym restriction or failed delivery retains the item/metadata. Existing untyped legacy boxes retain their normal-pool fallback. Typed metadata remains FIFO as in the existing save1 adapter; original per-item instance identity cannot be reconstructed from old merged stacks. No existing member, capture odds, combat balance or spawn density changes.

After six party members, the new member goes to the existing PC box, preserving the full party and active companion. Stock and type queue are consumed once after successful delivery. Late delivery failure rolls back party/PC append, item stock, type queue and seen additions, releases the runtime reentry guard and removes the false success receipt. Already consumed random numbers are not rewound. Ownership alone does not unlock Pokédex entries. The existing source effect27 is used; capture effects remain reserved.

Bag details now show the next box's type, actual level30 reward and PC-overflow rule before the player presses the existing use action. This does not add a new random reward source or price.

## Verification

- tests/pro-box.cjs validates all archived checksums,210/53/27/0 counts,15 source pool/order rows against the original Lua and existing exported pools, exactly15 selection rolls, drift guards, and reference exclusion from dist.
- tests/pro-box-browser.cjs:285 assertions, including56 complete original-Lua action/helper comparisons (every entry of all15 pools) with identical gender/personal stats and random-call counts;30 party/PC type-delivery scenarios, source level, legacy fallback, unknown/mismatched metadata, missing catalog, late failure rollback, one-time consumption, no ownership-only Pokédex unlock and JSON reload. An actual bag tap sends a seventh member into PC and survives page reload.
- Existing NPC gift/transaction suites remain required after extracting the shared gender helper. Full npm test/browser, old0.1.30 JSON/save/SW upgrade and exact-head CI must verify this checkpoint. Headless tests do not certify a physical phone or new30-minute endurance.

## Remaining restoration work

Keep the original missing Venom/UID1000 placements,24 unverified wardrobe unlock routes, engine clock/light behavior and physical-device gaps explicit. The recovered action/movement archive now enables exact follow-up audits; it does not mean all210 bindings are reimplemented. In particular, the original Rare Candy action grants player experience via the server's level curve, whereas the established offline item increases companion level. Do not silently replace that adapter with a fabricated trainer-level system or server-scale progression. Validate additional action/movement behavior from the recovered source before changing stable offline rules.

Full integrated npm test and npm run test:browser passed locally in headless Edge, including the existing NPC gifts/transactions, Casino, map clock and all earlier restoration checks. Controlled0.1.30 JSON/save/SW upgrade and reload passed. See PR15 for latest exact-head CI; no merge/deploy/version authorization.
