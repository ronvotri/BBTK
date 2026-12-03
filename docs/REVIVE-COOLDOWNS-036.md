# Source Revive cooldown isolation — candidate 0.1.36

The original revive action restores the selected ball HP and clears its twelve move recharge attributes; it does not rebuild other party members' timers. The offline implementation cleared only stored recharge for a reserve member, leaving its cached cooldowns active. Reviving the active member invalidated the entire cache, which could rebuild unrelated relative timers from stale stored values and extend their remaining duration.

`resetMemberCooldowns(index)` initializes the existing bank once, clears only the chosen member's stored and cached form banks, and refreshes the active bank only when that member is selected. Revive uses this operation. Other members keep the same timer deadlines and bank identities; reserve Revive preserves active actor/target/control state. The native source effect25 is emitted at the trainer, including reserve use.

The regression reproduces the original failure before the fix. Browser checks exercise active/reserve/consecutive Revives, elapsed timers, switching, save1 reload, ownership preservation and invalid requests. Eighteen full original-Lua oracle cases verify the real twelve-slot reset on all nine original charged/discharged ball styles. Original source hash is recorded in `generated/revive-cooldowns-source-036.json`.

Existing KO-only revival, offline usable-ball adaptation, item cost, combat balance and save schema1 remain. This does not claim a full server item-slot/controlcd engine. Full local/CI/live evidence is appended after validation. No main merge, release/version bump, tag, new asset or database import.

## Verified checkpoint

Runtime `9af2062ae5fe768085ffdccdc813190e8df13031` passed full local logic/browser and [CI131](https://github.com/ronvotri/BBTK/actions/runs/47007888688). Production `47829d4e` serves the old URL;79 focused actual-host checks,23 public file hashes, save1/mobile/HM/animation/offline reload and zero page errors are recorded in `generated/revive-cooldowns-validation-036.json`. Main is unchanged.
