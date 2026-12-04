# BBTK — Local to Cloud gameplay handoff, 2026-12-03

This is the current handoff requested by the owner. Read it before historical CLOUD-TO-CODEX checkpoints. User design decisions and AGENTS.md remain binding. Do not reset to older commits or redo already verified restorations.

## Git and live state

- Repository: https://github.com/ronvotri/BBTK
- Continue branch: `feature/quest-chest-town-return-036`; draft PR15: https://github.com/ronvotri/BBTK/pull/15
- Main remains `2ab650959c1e6edeb63ba98b60c2fede20f3d839`, package0.1.35. Candidate0.1.36 is unreleased. Do not merge main, tag or bump release version without owner approval.
- Latest tested/runtime commit: `9af2062ae5fe768085ffdccdc813190e8df13031`.
- Exact runtime CI131 PASS: https://github.com/ronvotri/BBTK/actions/runs/47007888688 . Later documentation-only handoff pushes may trigger another CI; inspect its real status, do not claim an unchecked run passed.
- Owner-authorized old test URL: https://bbtk-web.pages.dev/ ; Cloudflare production47829d4e serves the tested runtime. This is a test deployment from the feature branch, not a Git main merge.
- Local working tree was clean before this documentation-only handoff checkpoint. Fetch and inspect actual status/remote/head before doing anything; retain newer commits and uncommitted work. Never reset hard or force push.

## Read in order

1. AGENTS.md
2. CODEX-TO-CLOUD-036.json and this file
3. HANDOFF.md, CODEX-NEXT.md, RESTORATION-FINISH-036.md
4. SOURCE-PORT.md, COMBAT-6-ACTIVE.md, ENDURANCE-036.md
5. REVIVE-COOLDOWNS-036.md, SOURCE-OWNERSHIP-036.md, NPC-BRANCHES-036.md, NPC-REWARDS-036.md
6. Generated source/validation ledgers referenced by those documents. Historical counts such as42/32 skill rules are superseded.

## What is already implemented and verified

- Current move inventory265/265 mapped with projectile/helper pending0. This is mapping coverage, not100% gameplay/engine equivalence. Preserve six active/four passive and one bounded multi-hit damage budget/one KO reward.
- Complete original art reference:61 atlases/61977 SPR slots;10171 item,1078 look,203 magic and37 projectile DAT entries. Raw reference archives stay excluded from Web boot/precache. No invented art/frame or Pokéball substitution for unknown skill effects.
- Actual aquarium animation and native furniture lookup, source NPC walking/idle, wardrobe44 pairs/four masks, original source effects/projectiles and reviewed timing/area adapters.
- Source movement/doors/snow/plates/Valley/fishing/HM travel, nine verified healers, City2 exact alias repair, manual KO capture/source odds and natural level rules, mobile collision/seam checks.
- Full original-map/container/chest inventory and real placed quest rewards; PC/save/import/export and explicit update/offline Pages redirect repair.
- All31 original NPC script files explicitly inventoried with current source hashes and implementation/owner/source-limit status. Inventory does not certify every branch.
- Native Mew-bag reward,23 source bag capacities,22 Rikando offers/24 Hugh trades;20 furniture offers/nine stone buybacks; mastery/lock/nickname/Casino paths; bounded lossless NPC timers and actual Gym AFK grace.
- Explicit unique ownership from earned Master Ball through manual catch/party/PC/reload; Heather non-sale guard. Old untagged saves are not retroactively tagged. Mixed stacks spend tagged balls first as a documented offline adapter. Nine Kanto Champion conversions preserve ownership/stats.
- Latest fix: Revive clears the chosen member's cached/stored form cooldowns while unrelated timers keep their original deadlines; source effect25 at trainer.79 focused checks include18 full-Lua cases. Full local npm test/browser and CI131 passed. Actual old host passed79 checks,23 file hashes, save1 reload/mobile/HM/owned animation/offline reload with zero page errors. Proof: generated/revive-cooldowns-validation-036.json.
- Prior30-minute endurance evidence belongs to its recorded runtime; do not report it as a fresh endurance test of a later commit. Physical-phone performance remains unverified.

## Original source in Cloud

The local source `D:/3rd bbtk lvl` was read-only; Cloud may not have that drive. Use checked-in, checksum-verified references rather than repeatedly requesting inaccessible files:

- `assets/original-library/manifest.json`: complete original source archive and DAT/SPR reference indices. Source files have rawBase64 and SHA256; use the manifest's actual paths/formats.
- `assets/source-item-actions-036/registered-source.json.gz.b64`:53 exact registered scripts/210 bindings.
- `assets/source-spells/`: original spell references; inspect its manifest.
- Other focused source packs/manifests for movement, NPC rewards/actions, native outfits/items/projectiles and original shaders are already checked in.
- Read `docs/generated/registered-action-status-036.json`, `npc-source-coverage-036.json`, `unregistered-monster-files-036.json` and restoration/source-move coverage. No source accounts/DB/server binaries/private credentials belong in Web or commits.
- Asset extraction work is separated on source branches; newest NPC reward art branch `feature/source-npc-rewards-036` at5697e59 was already integrated. Do not import it twice or delete separate branches.

## Work to continue

Run baseline first. Audit source-supported action/NPC/quest paths against real runtime transitions, not just existence of a script or a greeting. Prioritize reproducible remaining bugs in item effects/cooldowns/statuses, reward/gate/identity preservation and complete mission flows. Use actual original Lua oracles where useful. Fix real discrepancies within the existing offline design; do not invent quests or silently rebalance skills, wild density, catch rules or sprite quality. Clearly label deliberate offline adapters.

Known genuine source limits: Venom55003 and UID1000 placements are absent in the complete supplied OTBM; UID1000 reward attributes are incomplete.24 quest-only wardrobe unlock writers remain unverified. Original Helix helper/team is unavailable; local campaign placement/lineups are explicit adapters. Ronny rental is under maintenance in source. Bill steel/dark reward pools are absent. Ly Ly has only greeting/storage.34/38 Surf sets have one source frame;88 wardrobe looks have one Y pattern. Engine C++/complete audio are unavailable.185 unregistered XML are files, not185 missing species or a Gen2 release (56 NPC,74 Shiny/special,12 legend-folder,43 other). Current scope is Kanto. Do not repeatedly fabricate missing data or call these original restorations.

## Non-negotiable behavior and workflow

Fully offline; save schema1/key `pokebbtk-standalone-v001`; preserve JSON imports/exports and old saves. Manual KO-first ball throwing only. No automatic attacks on unselected Shiny. Other/7/Blink retain valid targets. Preserve original loading art, mobile joystick/simultaneous skill input, light type-accent UI and map fog/60% opacity. Keep owner250ms walk and current balance. No accounts/server dependencies.

After a substantive batch run npm test and npm run test:browser, inspect relevant image/control/performance regressions, update HANDOFF/CODEX-NEXT and evidence, then commit/push the same feature branch/PR15. Do not weaken assertions merely for green CI. Verify CI for the exact runtime. Tests use headless Playwright: install Chromium in Cloud if required. Test locally reproducible scenarios, distinguish emulation from real phones.

The owner wants the old URL updated after successful tests, without merging main. Local deployment used existing authorized Wrangler OAuth; it is not transferred in this repo. Cloud may deploy only if its environment already has authorized credentials. If it lacks them, push tested changes/artifacts and report the deployment limitation honestly; never merge main to trigger deployment, expose tokens in chat/repo or claim the old URL changed without verifying actual public assets. The workflow's feature deploy job is skipped by design. Read current deployment docs before changing anything.
