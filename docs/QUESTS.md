# BBTK quest development

| Quest group | Candidate status | Evidence |
| --- | --- | --- |
| Oak, Eltie, Shiko Erye and original gym leaders | Playable with offline adaptations. Eltie and Shiko include gated tasks and reward claims. | [Source port](SOURCE-PORT.md), [story browser scenarios](../tests/story-browser.cjs) |
| Lance, Bruno, Agatha, Lorelei/Captain Jimmy and Athena | Playable in the campaign adapter. Bruno and Agatha run battles through their NPCs because the supplied map lacks the corresponding door placements. Athena has a fixed trainer sequence. | [Campaign runtime](../src/campaign.js), [campaign tests](../tests/content.cjs) |
| Mapped quest chests | Five of seven registered quest UIDs are placed in the original map; owner-confirmed web binding restores Venom55003 at1273,964,9. UID1000 remains unplaced/incomplete. | [Chest inventory and tests](CHESTS-036.md) |
| Original Helix team and quest outfits | Helix uses an offline lineup. The original team/helper and original unlock conditions for18 clan-named outfit pairs and6 other costumes remain unverified. Outfit132 now follows the owner's all-Gym-badges rule; the clan outfits are not proven to follow Bill's17 elemental promotions. | [Restoration ledger](RESTORATION-FINISH-036.md) |

## Local route verification, 2026-12-03

The complete Jimmy/ship chest/Jimmy/Lorelei itinerary is walked through real blocking Pokemon and original floor actions in a built headless browser:2414 steps and51 defeats. The chest and one-time Dive/80000EXP chain survive save1 reload. Source on-use ladders are part of the walk; no teleport or new placement was added. Level100/supplies/initial Lorelei approach are fixtures and simulation is accelerated: this is not new-player difficulty certification. Athena and commerce routes are also covered. [Local QA scope](LOCAL-GAMEPLAY-QA-036.md).

## Story guidance

The Nhiệm vụ shortcut next to Túi đồ lists all eight tracked story quests, including completed chapters. The separate translucent line on the game screen shows the current chapter. Tap its title to show the next action. The suggested order is Oak → Eltie → Shiko → Lance → Bruno → Agatha → Lorelei → Athena. After Oak, the guide picks up an in-progress chapter before suggesting a new one. This is guidance and never blocks independent quest play.

Players can select a quest from the list to show on the HUD. That selection persists in save v1. Select automatic tracking from the same quest to resume the suggested order. Completing the selected quest also returns the HUD to that order.

The guide reads existing save v1 progress. Agatha displays the defeat count and sends the player back for the reward at completion. Lorelei's chain points to Captain Jimmy, the ship chest or Lorelei by stage. If the target cannot be reached by the current same-floor NPC navigation, the map can show its location without exposing unexplored terrain. A chest marker never interacts with the object. [Mobile browser tests](../tests/quest-guide-browser.cjs)

Eltie shows the number of Pokédex entries still needed. Shiko shows total and per-species progress during hunts and counts only targets required in the current hunt. Bruno's guide checks the same party-or-PC Onix requirement as the NPC.

Lance checks the Dragonite Pokédex requirement before updating quest state. A full Crystal Stone stack leaves the Charizard Heart and reward claim available. The NPC dialogue explains the refusal, and a successful retry grants the item and trainer XP once.

Athena's tower records each trainer victory on the last knockout, before the next game tick. Saves from an unfinished trainer battle restart the same trainer. The tracker shows completed trainers out of six. Athena places the level 20 Tyrogue in the PC when the party is full and confirms the destination in her dialogue.

Lorelei confirms the dive unlock and 80,000 trainer EXP in her dialogue. Dive and surface hold the movement lock while the destination loads, then validate the terrain and complete in one transition. Failed loads and blocked terrain preserve the current position and travel mode.

Captain Jimmy's dialogue follows the current ship quest stage after accepting, reporting and unlocking Dive. Leaving a trainer battle between opponents cancels the remaining lineup before the game can spawn the next Pokémon outside the arena.

## Workflow for quest changes

1. Trace the actual entry point, prerequisite, stage and counter, objective location, completion and reward. Start with the current Lua/XML/map evidence and the quest's runtime in `src/campaign.js`, `src/story.js` or `src/map-actions.js`. Record any intentional offline adaptation.
2. Give the player a way to learn the next actionable step. Verify that the NPC or object can be reached on the correct floor after the appropriate gates, and that returning to claim the reward remains possible.
3. Use the existing save v1 quest state for progress and claims. Exercise premature actions, completion, mid-quest reload, reward retries and duplicate claims. If a quest claims an item and advances its stage together, verify that insufficient bag capacity leaves the claim available.
4. Run the matching logic and browser tests. The existing QA scenarios can relocate a player to a legal approach tile to test an interaction. Record a distinct result when actually verifying the travel route between steps.

## Upstream references

These are optional references for BBTK's existing JavaScript and Lua implementation, pinned to upstream commit `93d39af1870675611f2542b4aa417cd42b2314a0`.

| Skill | Use in BBTK |
| --- | --- |
| [RPG](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/93d39af1870675611f2542b4aa417cd42b2314a0/skills/genres/rpg/SKILL.md) | Specify quest stages, objective counters and claims. |
| [Dialogue Systems](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/93d39af1870675611f2542b4aa417cd42b2314a0/skills/disciplines/dialogue-systems/SKILL.md) | Check NPC dialogue choices against the current stage and keep UI text separate from state changes. |
| [Save Systems](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/93d39af1870675611f2542b4aa417cd42b2314a0/skills/disciplines/save-systems/SKILL.md) | Plan compatibility and reload checks around the existing save format. |
| [Level Design](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/93d39af1870675611f2542b4aa417cd42b2314a0/skills/disciplines/level-design/SKILL.md) | Check map gates, return routes and progression that could leave a player stuck. |

Owner follow-up: [Venom location confirmation, full-Gym outfit132 and other provisional quest leads](OWNER-QUEST-RESTORATION-036.md). This supersedes earlier runtime missing-Venom/locked132 statements; original source inventories remain historical evidence.

Latest read-only source recheck: [415 archived hashes,1146-file inventory,7 mission crosswalk and current source gaps](QUEST-SOURCE-RECHECK-036.md). Canonical quest stages remain unchanged by the current sprite/keyboard/GM batch.

## Source Coliseum continuation,2026-12-05

[15-wave source rules and personal25-minute offline sessions](COLISEUM-036.md) replace new10-wave adapter runs; old saved runs keep their contract. [Fresh1146-file source inventory](generated/feature-source-recheck-036.json) does not find missing Gym/clan quest writers. PXG reference is authorized, but NPC practice is available with4 verified Gym lineups using isolated copied progress; additional Gym/League and actual LAN PvP are still unfinished. The later clan section describes the explicitly new offline-reference adapter.

## Clan Kanto offline-reference candidate,2026-12-05

[Clan quest adapter](CLAN-QUESTS-OFFLINE-036.md) adds9 paths/36 promotions, explicit recruitment, genuine-source outfit rewards, actual-loot fees, manual KO-first fresh capture hooks, typed hunts and isolated timed trials. Native clan quest writers/placements remain unverified; this does not relabel the old18 outfit gates as recovered source. Existing story quests remain unchanged; a joined clan appears as the ninth journal entry with normal tracking. [Owner map backlog](MAP-EDITOR-BACKLOG.md) records Cinnabar and other editor work without fabricating placements.

## Source Gym and NPC follow-up —2026-12-06

[Verified-source Gym completion and portrait batch](GYM-NPC-RESTORATION-036.md) adds the missing four native Gym money/trainer-EXP grants, guarded pending claims, native login battle-state reset and a ninth journal entry (tenth with a joined clan). Existing eight story chapters remain unchanged. It also connects26 source NPC palette placements and preserves73 existing native base portraits. Full validation/publication is recorded after testing; additional Gym/League teams and original outfit writers remain source-limited.

## Owner map-authoring workflow — 2026-12-12

Smart Region imports quest/AID/UID as inert references by default. House/Town off by default. For a NEW quest, the map author prepares the physical room(s), NPC/chest/door locations and requested interaction anchors on a disposable Working-World copy; record exact coordinates, item IDs, existing source AID/UID if applicable, and whether this is a new task or a relocation. Do not assign an arbitrary live UID until the registry and existing map have been checked. Define stable quest identity, start NPC/interaction, prerequisites, stage/objective counters, return/claim interaction, rewards, repeatability, and one-time save behavior in the BBTK runtime. Choose the existing appropriate adapter (campaign/story/map-actions/clan or a reviewed new handler), then bind only verified map IDs. Existing supported reward UID relocations (55000/55001/55002/55003/50004/50013) retain their handler and claim identity, not a duplicate reward. Never execute imported foreign Lua. Source-reference capture is not a new quest implementation. Local Build Test, interaction and route QA, and old-save/duplicate-claim checks precede any deployment. Future Quest Reference Manager and Quest Builder are proposed tooling, not currently installed features.


Quest Builder v1 candidate: [draft schema, validation workflow and runtime acceptance contract](QUEST-BUILDER-DRAFT-V1.md). It is read-only and does not create playable quests yet.
