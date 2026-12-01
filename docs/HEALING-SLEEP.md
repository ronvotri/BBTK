# Source healing and sleep — 0.1.24

Evidence: packed `scripts["actions/scripts/moves.lua"]` unchanged, SHA recorded by `npm run audit:source-moves`. Line numbers below use the original decoded file. Tests assert actual Lua calls and real active-slot owners; source read only, no Lua execution for combat.

| Move | Lua lines / behavior | Offline implementation |
| --- | --- | --- |
| Recover | 2296–2315: 50% max HP; primary Psychic/Ghost 80%; Focus ×1.5 consumed; caster magic139 | 35% / 50%, same primary-type branch and Focus, clamp HP |
| Softboiled | 2484–2503: 50%, Focus ×1.5; caster132 | 35%, same Focus and native placement |
| Roost | 1213–1234: 50%, Focus ×1.5; caster28 | 35%, same Focus and placement |
| Rest | 2316–2340: full heal, sleep146; Snorlax258 10s, Big Snorlax748 outfit7s/sleep10s, Tauros987 and Dewgong986 7s, other sleep7s | Full heal and durations, existing actual outfit sheets, self-sleep bypasses hostile status-immunity/Invisible. Does not consume Focus. Repeated sleep magic on world clock; granularity ≤250ms. Pose cancels on recall/switch/form/floor/KO/travel. |
| Nightmare | 1346–1364: sleep base14, Focus21; ghost131. Animated '+' only, **no health-add call** | Sleep required, one bounded hit power14, no healing. Existing offline Focus damage bonus35% instead of source 50%. |
| Dream Eater | 3011–3030: sleep base12, Focus18; psychic131, heal maxHP×base/40 | Sleep required, one bounded hit power12; heal30% or45% only after nonimmune landed hit. Same existing Focus damage bonus35%. |

## Deliberate adaptations

`lib/doDamageElement.lua` adds random attack damage even when base=0. The original sleep moves can therefore hit awake targets; Dream Eater heals zero then. Offline intentionally spends one cast cooldown but deals/heals zero when awake, and preserves conditional Focus. It does not apply invented canonical sleep/dream damage. Source real-damage overrides can bypass type immunity; offline keeps immunity and never rewards an immune/invalid hit with healing. Nightmare's misleading '+' is not shown as a fake receipt.

Wild actors use the same healing percentages against actual maxHp, only if the move is a learned active (not an extra passive), below40% HP, at least15s healing cooldown and normal AI cast cadence. Sleep strikes share target/LOS/range/floor/safe validation and attacker-specific guard/reflect. Healing does not grant a generic guard buff or clear the selected target. All transient Rest pose state stays outside save v1; normal status/cooldown serialization is preserved.

## Validation and limits

Baseline 0.1.23 full `npm test` and `npm run test:browser` PASS. Added deterministic `tests/healing-sleep.cjs` and headless `tests/healing-sleep-browser.cjs`: actual active slots, caster magic, Focus once, caps, self-sleep/species poses/cancel, awake/asleep, immunity, target lock, wild healing and native Rest sheet. Full suite includes offline reload, mobile emulation/rotation, Other and save regression checks. Browser screenshot `test-results/healing-rest-native.png` is generated, not shipped artwork. No physical-phone test.

Mapping rises209→215/264; active180→186/212; remaining49 rules. Mapping is not full gameplay/native art parity. Seed Bomb and all remaining CODEX-NEXT batches remain pending; native projectile export/integration is independent. No skill-specific missing native art is substituted with capture FX.
