# Controller quick use follow-up —2026-12-06

The owner confirmed the shoulder/trigger mapping was already correct. The reported ball shortcut selected a ball but did not throw: gamepad item chords used the same `activateQuickSlot` selector as touch.

`activatePadQuickSlot` treats an item-layer+slot edge as one explicit manual use. For balls it selects the assigned ball if needed, then delegates to the existing Throw-button guards and target picker. Repeating the same selected slot throws rather than cancelling aiming. Held buttons, neutral frames, item-chord release and an idle active ball do not throw. A living/no eligible target does not consume a ball. Touch/keyboard selection and manual Throw remain unchanged. No shoulder/trigger index swap, binding migration, save schema, catch odds or balance changes.

The new browser regression simulates standard Xbox/Switch/PS plus mapping-empty Android: all6 item slots including L1/R1, all6 left-trigger shortcuts, ordinary shoulder skill slots,7 actual manual KO-first throws, selected-KO priority, held suppression, no ball spent on a living target and unchanged touch aiming. Source terrain/controlled spawns and deterministic capture rolls are explicit fixtures; physical controller testing remains pending.

Final commit/CI/Web evidence will be recorded after validation in HANDOFF/CODEX-NEXT. DME setup and map round-trip work is separate from gameplay; no edited map is included in this runtime.
