# Bag redesign discussion — 2026-12-03

This is a design checkpoint for the seven-tier rebalance. The later owner-requested equipment slot/one-item consumption is implemented separately; capacities/acquisition below remain deferred to Cloud. See HANDOFF.md for the exact published checkpoint.

## Owner direction

- Latest correction: starter Pokebag has10 slots, replacing the earlier40-slot
  proposal. The owner requests the full current list before redesigning tiers.
- A visible equipped-bag slot belongs in character equipment; this slot and one-item consumption are now implemented following the owner clarification.
- Equipping consumes the inventory bag; replacing destroys the old equipped bag.
- Shop bag stock should disappear for that character after buying that type.
- Rarer/upgraded bags should motivate progression. The seven tier capacities are now approved below; prices, retirement of other
  designs and save/overflow migration still need implementation in Cloud.
- Preserve existing saves/items during migration. The above is an owner-authored
  offline redesign, distinct from the original source container engine.

## Latest agreed tiers (Cloud implementation deferred)

Pokebag10, Great20, Super30, Ultra40, Scyther60 (diamonds), Dragonite80 (diamonds), Mew100 (quest). Owner explicitly deferred bag implementation to Cloud and requested Mark/Heather UI work now. Preserve these numbers; the older six-tier suggestion in chat is superseded. The commerce-UI batch did not alter bags. A later owner clarification now authorizes implementing the equipment slot and one-item consumption; seven-tier capacity/default starter/stock redesign still stays with Cloud.

## Current Web inventory:27 bag types

| Common bag | Server ID | Current offline capacity | Current Mark price |
| --- | --- | --- | --- |
| Pokebag | 1994 | 40 | 40 coins |
| Great Bag | 1997 | 60 | 200 coins |
| Super Bag | 1999 | 90 | 1000 coins |
| Ultra Bag | 2003 | 120 | 5000 coins |

The23 Pokemon designs below all have original containerSize64, verified by
`assets/npc-rewards-036/manifest.json`, `rewards.json`, original `items.xml` and
`tests/npc-rewards.cjs`. Their art does not currently imply different capacities.

| Design | Server ID | Original acquisition evidence |
| --- | --- | --- |
| Pidgeot | 12897 | Rikando |
| Dragonite | 12898 | Rikando |
| Cubone | 12899 | Rikando |
| Haunter | 12900 | Rikando |
| Machamp | 12901 | Rikando |
| Charizard | 12902 | Rikando |
| Arbok | 12903 | Rikando |
| Pikachu | 12904 | Rikando |
| Victreebel | 13102 | Rikando |
| Scyther | 13103 | Rikando |
| Snorlax | 13104 | Rikando |
| Mew | 13106 | Time Maker reward table, stage7 |
| Sandslash | 13107 | Rikando |
| Wartortle | 13108 | Rikando |
| Vaporeon | 13109 | Rikando |
| Jolteon | 13110 | Rikando |
| Flareon | 13111 | Rikando |
| Mr. Mime | 13112 | Rikando |
| Eevee | 13113 | Rikando |
| Aerodactyl | 13120 | Rikando |
| Geodude | 13121 | Rikando |
| Golduck | 13122 | Rikando |
| Jynx | 13123 | Rikando |

The original Rikando table prices all22 designs at5 diamonds (item2145), not
an invented points currency. Its literal eligibility test uses `> diamonds`,
despite removing exactly5; retain this as source evidence when deciding whether
to repair the adapter, rather than silently misdescribing it as `>=5` parity.

## Existing behavior to replace carefully

`World.equipBag` now consumes exactly one bag and stores its ID/capacity in character equipment. Replacing destroys the old equipment without removing ordinary contents. `bagEquipmentVersion:1` migrates a legacy equipped bag out of inventory once; absent inventory never generates a free copy. Extra unworn copies remain independent items and may be stored. The character slot opens an owned-bag chooser.

Capacity is still the existing display capacity, not a universal hard inventory limit. The approved new seven-tier capacities/default starter/once-per-type shop stock and original-acquisition redesign remain for Cloud. A true capacity redesign needs explicit policies for legacy overflow, quest rewards, loot, source Lua transfers and depot withdrawals; never silently delete items. The current27 catalog entries/capacities and diamond rewards/prices are not rebalanced by the equipment-slot patch.
