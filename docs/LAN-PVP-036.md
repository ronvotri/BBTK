# LAN PvP continuation — transport foundation

This is new offline networking infrastructure, **not restored native BBTK PvP** and **not a playable two-player battle yet**. `src/lan-session.js` is deliberately excluded from `tools/build.mjs` and the shared single-player Web. There is no public PvP button, fake opponent, reward or change to a save.

## Implemented

- Real ordered WebRTC data channel; empty ICE-server list, no STUN/TURN or Internet signaling service. One player generates a local offer code, the other returns an answer code. Both contain temporary direct connection information; never log, commit or persist the codes.
- Non-trickle pairing waits for ICE gathering with a finite deadline. Reject malformed/oversized codes, non-host candidates, incompatible rules fingerprints, wrong rooms, duplicate answers and unexpected channels. Manual cancellation closes pending ICE waits and all timers.
- Versioned, sequential, bounded packets. Each side independently toggles ready/unready; one side cannot mark the other ready. Unknown messages, replay/gaps, invalid roster/ready data and send backlog close the session.
- Roster projection allows only a display name and up to six species/level/boost/size/gender records. It never imports a save, GM capability, inventory, quest, credentials, account, private database or original item ownership. No roster record can write to a World. Event roster copies are detached.
- Disconnect/leave clears readiness and remote roster. A fresh session is required to pair again; no unattended reconnection or automatic match start.

The caller supplies the catalog and a 64-hex rules fingerprint. This layer compares fingerprints, but **does not yet compute the complete combat-rules fingerprint**. It does not assert that species/level alone are enough to reproduce a player's combat state; source traits, selected moves, statuses and battle identity need a separate reviewed snapshot contract.

## Test scope

`npm run test:lan` includes strict protocol unit cases and **real RTCPeerConnection/RTCDataChannel between two independent headless browser contexts**, with actual ICE, manual offer/answer exchange, roster delivery, ready/unready, peer close and unchanged storage sentinels. No WebRTC mock is used in that browser test. Unit fault injection covers timeout, cancellation during ICE, pending-answer race, invalid sequence/version/room/packet/roster, unexpected channels, backlog and connection loss.

Both browser contexts run on one machine using a temporary loopback test page. That proves actual local transport and protocol behavior, **not physical two-device Wi-Fi, firewall, AP/client isolation, Bluetooth or controller support over LAN**. No media permissions or camera/microphone are requested. This is direct networking, not Internet matchmaking; some network/browser configurations may prevent direct peers.

Checkpoint **03828df5589cd07979cc700b8a2696ace1aba65c** passed local npm test/test:lan on headless Edge/Windows and [CI21](https://github.com/ronvotri/BBTK/actions/runs/47523938948) on Ubuntu: source audit, all logic, real Chromium LAN and all74 gameplay browser suites. [Machine-readable evidence](generated/lan-session-validation-036.json). All24 packaged production files remain byte-identical to the previous frozen9dbf67d package. No deployment was made; later documentation-only commits do not change tested code.

## Native evidence and remaining work

Read-only source:

- `data/movements/scripts/pvp.lua`: team storage60008, original red/blue entry/exit coordinates and outfit colors.
- `data/talkactions/scripts/pvp.lua`: count online participants by team.
- `data/creaturescripts/scripts/pvp.lua`: restore HP/clear team and broadcast defeat; source exit1,1,1 is unverified/unsafe and must not be copied into offline return behavior.

Those scripts depend on the native multiplayer engine; they do not define a symmetric browser PvP simulator. Do not execute account/database/server processes or equate an AI Gym battle with a remote player's battle.

Additional source gate check: `data/lib/bbtk function.lua:isEnemy` (starting line556) resolves Follow Me ownership, then permits wild↔player or NPC-Pokémon branches. It does not read PvP team storage60008. Seven controlled Lua-oracle cases passed locally: owned↔wild, owned→NPC Pokémon, rejection of NPC actors/safe areas, Follow Me faction, and rejection of two different player-owned Pokémon even with red/blue owner flags. The unmodified source function ran through bundled Fengari with controlled creature/master/storage APIs (`test-results/pvp-source-gate-oracle.cjs`, ignored local probe). This proves this helper's behavior, **not absence of every possible PvP damage path or engine modification**. The original damage helper calls this gate; an offline symmetric PvP adapter needs an explicit reviewed enemy rule.

Still required before a playable LAN UI/publication:

1. Explicit accepted/locked roster and shared combat fingerprint, with a copied, isolated battle state. No temporary role swapping on a live World: scheduled effects retain caster/member/side identity.
2. One authoritative simulation with validated bounded remote intents, symmetric player-owned skill budgets/statuses/passives, shared seed/tick, target/position/KO verification and reconnect/disconnect policy. Do not cast an opponent as ordinary wildlife and claim symmetric balance.
3. Real visible arena/control/remote-state synchronization, both players' consent and clear exit; no real-save XP, money, items, HP, clan or Gym rewards affected by a copied practice duel.
4. Headless two-peer movement/skill/status/KO/cancel/desync tests, mobile views and an actual two-device Wi-Fi test when available.

API references: [MDN createDataChannel](https://developer.mozilla.org/en-US/docs/Web/API/RTCPeerConnection/createDataChannel), [MDN ICE gathering completion](https://developer.mozilla.org/en-US/docs/Web/API/RTCPeerConnection/icegatheringstatechange_event). These justify the WebRTC API usage, not original-game parity.
