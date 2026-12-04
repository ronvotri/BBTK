# Prompt: Cloud work alongside the local session

Copy the block below into the other session. Local uncommitted files are not automatically in Cloud; fetch GitHub and read the current checkpoint before assessing completion.

```text
Continue BBTK: https://github.com/ronvotri/BBTK
Local branch: feature/quest-chest-town-return-036
Draft PR: https://github.com/ronvotri/BBTK/pull/15
Web: https://bbtk-web.pages.dev/

A local Codex session is actively implementing source sprite scaling,90–110% individual sizes, flight controls/speed, no flight/KO shadows, cross-floor map marker, configurable keys and private-save-only GM. Read AGENTS.md, docs/HANDOFF.md, docs/CODEX-NEXT.md, docs/SOURCE-SIZE-KEYS-036.md, docs/QUEST-SOURCE-RECHECK-036.md and docs/QUESTS.md. Do not assume pending work is already live; verify exact commit/CI/deployment notes.

Fetch and create a separate cloud/quests-parallel-036 branch from the latest remote development head. Do not push to the local feature branch, merge main, force push, change release version/tag or deploy the shared Cloudflare site. Work on quest/NPC source research and independently reviewable changes only. Avoid the local render/movement/keyboard/GM files. If the same file is needed, record a proposal for later integration. Report your own branch/commits/tests so the local session can cherry-pick explicitly.

Keep offline, save1, six active/four passive, mobile controls and manual KO-only capture. Original source archives are in assets/original-library and assets/source-spells; Cloud does not inherit the local D: drive or private character files. Do not invent source quest gates, wardrobe entitlements, Gym badges, chest rewards/placements or sprite frames. Distinguish original content, owner-approved adapters, tested routes and genuine source gaps. Never bundle raw private DB/account/save material.
```
