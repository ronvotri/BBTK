# Original NPC callback and Gym AFK restoration —0.1.36 candidate

Read-only source review identified recursive addEvent users in gym.lua, helix.lua and shiko.lua. Source checksums are in generated/npc-events-source-036.json. This batch uses existing exported Lua; no new art, database or raw source library is added to the Web payload.

## Defects and changes

The offline scheduler filtered every due event out of its queue, then invoked only ready.slice(0,10). A burst of25 actual Lua callbacks therefore executed10 and permanently lost15. The regression was reproduced before the fix. Now select at most10 due events by deadline/stable insertion order, retain all unselected events, preserve the100-entry queue cap and defer new zero-delay recursive work until the next tick.

Original Gym/Champion AFK callbacks revoke storage40006. The local bout did not observe that revocation. A scoped original watcher now ends its corresponding local battle when the source withdraws permission; removing trainer foes grants no KO reward/badge/refund. Callback ownership ties the three original battle-script users to the exact current battle object. Completed/abandoned/replaced battles release their pending Lua registry references. This lifetime cleanup is an explicit bounded offline adapter; the original Gym source itself schedules its watcher indefinitely.

A failed conversation previously could leave new delayed work behind after its inventory/progress rollback. Cancel only newly scheduled events owned by that failed turn, releasing their refs while retaining earlier accepted work and other sessions. The101st event releases its callback ref before raising the capacity error; rollback then releases the100 queued refs. Invocation also releases its ref after a callback error, and later callbacks still run.

## Verification

The dedicated browser suite uses actual Fengari Lua and the real original Brock/gym.lua greeting, fee, lineup and AFK closure. It tests burst retention, deadlines, zero-delay recursion, queue overflow/ref release, failed-turn late-reward prevention, accepted callback survival, callback errors, exact source grace/reset behavior, leaving Gym, normal badge victory and runtime-only save isolation. Full npm test/browser and exact-head CI remain publication gates; final evidence is recorded in HANDOFF/CODEX-NEXT and generated validation.

No source PvP/network session is enabled. Existing combat pace, original lineup/fees, save1 and mobile behavior remain. Raw Helix/Shiko callback usage is identified, but their complete AFK battle flow is not claimed newly certified by the Brock test. Prior endurance results remain evidence for their recorded runtime, not a new endurance certification of this queue change.

## Verified online publication

Runtime9f423567277aef74a12874720ae91f3c10857d9d passed baseline/final npm test, the complete npm run test:browser suite and exact-head CI117 (46961145495).32 focused checks reproduce/fix due-callback loss, queue rollback/ref release and actual original Brock/gym.lua AFK grace/reset/victory. Productionfc86f83b now serves the owner-authorized https://bbtk-web.pages.dev/; all23 public files match the tested dist. Actual-host32 focused checks, save1 reload, mobile bounds, animated info/HM UI and offline reload passed with zero page errors. See NPC-EVENTS-036.md and generated/npc-events-validation-036.json. No main merge, version bump, tag, new asset or database import. Source-limited restoration gaps and physical-device/engine certification remain explicit.
