# Build 10 candidate: handheld polish

Owner report: RP Mini remains low FPS even with lighting disabled. This is a separate candidate, not a released update. Keep full graphics quality and gameplay rules.

- Remove player-facing raw axis diagnostics, recorder, and native diagnostics. Keep actual remapping, deadzone, family, live buttons and legacy saved mappings; auto-detect axes by default.
- Forward Android joystick motion normally without serializing every motion sample into JavaScript; preserve native trigger key events and heartbeat.
- Complete visible menu focus traversal, retain focus across rerenders, reduce idle polling and duplicate normalization.
- Use numerical tile lookup and bounded art identity cache; batch adjacent depth artwork without reordering; avoid unnecessary canvas resets and HUD computations. Measure input, logic/save, drawing and UI separately using existing local FPS diagnostic.
- Eltie stays on floor 6 in the Oak lab PC room, chosen from existing walkable stair-connected tiles, avoiding PC/depot access and corridor bottlenecks. Preserve quest/script and NPC identity. Stationary placement avoids blocking access. No source-map edit.

QA: updated existing browser/logic regression tests and native candidate packaging for build 10, upgrade smoke 10 -> 11. Real RP Mini FPS and exact upstairs placement require verification. Save schema and signing identity remain unchanged. Build 9 stays published pending separate approval.

## Additional hot-path audit
After the first build10 candidate passed logic/native checks, found the encounter tick was checking the player and companion safety twice per alive spawn, before the distance gate. The new gate rejects irrelevant actors first while preserving finite natural disengagement, including wrong floor and far-away threat reset; infinite/scripted actors remain exempt. Relevant actors still recompute safety per actor (a skill can change state during the tick). Isolated execution of actual original and revised encounter prefix: 7680 combinations matched eligible actors, attackAt and wanderAt; synthetic 3097 distant actors: 6194 -> 0 safety calls, all finite threats cleared. This is an operation-count test, not measured physical FPS. Added full world regression to tests/wild-ai.cjs; CI pending for this commit.

Browser QA run 47695597301 failed trainer-capture-services-browser.cjs: the sidebar focus marker data-member duplicated the existing party dialog selector. Use data-menu-member exclusively for sidebar and add it to stable focus resolution; leave party markup/test unchanged. This fixes the selector collision itself, not a weakened test. Re-run complete QA before publishing.

## Quest & WebView follow-up requested by owner
Chrome on RP Mini is smooth and L2/R2 work, APK was slow and triggers unreliable; Firefox on RG Cube also slow. Native Android now passes L2/R2 through super.dispatchKeyEvent (no early return), observes only trigger edges; JavaScript browser-observed trigger values take priority individually, with native key fallback until each browser trigger is actually observed. No raw motion injection. No verified physical FPS yet.
HUD and journal show only accepted active quests, including real active gym/clan progress; stale pins cannot surface unaccepted/completed quests. Lorelei uses original stage -1 as unaccepted. Unaccepted tracked campaign quest givers and uncompleted Gym leaders have yellow ! markers drawn on top of gameplay, minimap and world map, independent of floor/fog and without physical NPC interaction across floors. Actual map placement and Lua quest data unchanged. Clan quests remain accessible via clan dialog before accepting. Marker rendering uses cached quest list rather than scanning Lua scripts per frame. Build10 tests to be updated for new UX.
