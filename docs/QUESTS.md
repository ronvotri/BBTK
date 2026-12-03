# BBTK quest development

| Quest group | Candidate status | Evidence |
| --- | --- | --- |
| Oak, Eltie, Shiko Erye and original gym leaders | Playable with offline adaptations. Eltie and Shiko include gated tasks and reward claims. | [Source port](SOURCE-PORT.md), [story browser scenarios](../tests/story-browser.cjs) |
| Lance, Bruno, Agatha, Lorelei/Captain Jimmy and Athena | Playable in the campaign adapter. Bruno and Agatha run battles through their NPCs because the supplied map lacks the corresponding door placements. Athena has a fixed trainer sequence. | [Campaign runtime](../src/campaign.js), [campaign tests](../tests/content.cjs) |
| Mapped quest chests | Five of seven registered quest UIDs are placed. Venom UID 55003 and UID 1000 lack a map placement. UID 1000 also lacks a complete Pokémon reward definition. | [Chest inventory and tests](CHESTS-036.md) |
| Original Helix team and quest outfits | Helix uses an offline lineup. The original team/helper and unlock conditions for 24 quest outfit pairs remain unverified. | [Restoration ledger](RESTORATION-FINISH-036.md) |

## Quest journal

The Hành trình tab already provides NPC navigation. When extending it, derive the current objective, progress and next destination from existing state. For example, Agatha uses stage 50008 and counter 50009, so the journal can show defeats out of 100 or direct the player to claim the reward when the goal is reached. For the Lorelei chain, direct the player to Captain Jimmy, the ship chest or Lorelei according to stage 50013. The journal should read progress without advancing a stage. [Current journal UI](../src/content-ui.js)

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
