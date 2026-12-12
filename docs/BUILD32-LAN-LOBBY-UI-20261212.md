# Build 32 — LAN lobby UI preview

Stacked on PR110 (ac348c925ea0d7df13b7ce3a0ab6adbbedc8363f), whose complete logic and browser CI passed. The panel is explicit-mount internal preview only. It selects owned slots, manually exchanges offer/answer codes, previews both immutable rosters and active/passive support, requires independent approvals and starts, and supports cleanup. No production menu, map, save, update feed or package release changes.

Current audit supports 81/844 active slots and 53/377 passive slots; unsupported or level-locked moves are disclosed, not silently replaced. The panel does not change battle eligibility. Arena rendering/input and physical device checks remain separate tasks. The caller must pause and isolate single-player input while mounting; this is not a production integration.

QA: browser test drives two contexts, portrait and desktop, actual built game and WebRTC, invalid empty selection, roster privacy, unsupported move warning, both approvals and starts, leaving and unchanged saves. New CI pending.
