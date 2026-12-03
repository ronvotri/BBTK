# Mark categories and Heather sale browser — 2026-12-04

Mark's item categories are visible buttons instead of a dropdown. Only stocked
categories appear; counts reflect actual unlocked stock or owned sellable items.
Pokeball, recovery, bags, tools, materials and other items are separate groups.
Search works with item names/IDs and ignores Vietnamese accents. Changing a
category resets list scroll; selecting another entry in that category retains
list position. On landscape, Mark uses a category rail, central stock grid and right-hand details. Buy/sell moves into the header; rotation restores the portrait arrangement without recreating the controls or losing pending input. The stock grid retains over45% of dialog height at844x390. The quantity/total/transaction area remains visible while long
descriptions scroll independently on small screens.

Heather remains the NPC who buys Pokemon from the player. Her party/PC source tabs move to a left-hand rail on landscape, with the
searchable list in the center and pinned quote/actions on the right. Portrait
retains the top source tabs. Global search filters the complete source list before
pagination, including nicknames and Pokedex IDs. Players can sort by original
order, price, level or name, and show only Pokemon the existing transaction API
currently permits selling. Sorting never reorders the actual party/PC arrays.
Cards show level, HP, actual price and why a locked/unique/unpriced Pokemon is
unavailable. Changing source/search/order/selection resets any pending quote.
Selling still requires an explicit quote confirmation, with a cancel action.

No price formula, currency, inventory, source NPC placement, badge gating,
ownership protection or last-party-member guard changed. Actual transactions
still use shopTrade/sellShopPokemon and revalidate identity, proximity, quote
and wallet at execution. Save schema1 and offline behavior remain unchanged.

`tests/commerce-tabs-browser.cjs` checks visible category membership, ID search,
real buy/material sale,96-PC-member global nickname search, price sorting,
eligibility/lock/owner protection, quote cancellation, direct PC sale without
party changes, reload and390x844/844x390/568x320 layouts. NPC approaches are
legal-position fixtures; physical phones are not claimed. Older commerce tests
now click the category buttons instead of selecting the old dropdown.

The owner deferred bag mechanics to Cloud. The approved seven types are
Pokebag10 / Great20 / Super30 / Ultra40 / Scyther60 (diamonds) / Dragonite80 (diamonds) /
Mew100 (quest). See BAG-DESIGN-036.md. Current runtime capacities and bag
consumption are deliberately unchanged in this UI batch.
