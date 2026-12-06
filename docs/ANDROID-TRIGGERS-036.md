# Android trigger chords and Settings navigation —2026-12-06

> **Đính chính 2026-12-06 (đo trên RG Cube):** nguyên nhân thật là Chrome Android không báo L2/R2 (16 nút/8 trục, trục 2–7 = 0, không phím), Firefox thì báo. Các giả định layout cò analog bên dưới **không khớp RG Cube**. Xem HANDOFF.md.


Owner reports desktop chords work but RG Cube/Chrome still casts ordinary skills while L2/R2 is held; no raw device trace was supplied. Do not call PC simulation a physical RG Cube certification.

Code-reviewed defects and fixes:

- Trigger buttons shared the55% threshold with face buttons. Normalize trigger values and use12% activation /5% release hysteresis; keep face-button thresholds unchanged. This accepts deliberate shallow trigger holds without threshold chatter causing repeated clicks.
- Automatic Android6 inference accepted only six axes, missing the same trigger2/5 layout with an additional two hat axes. It now handles six/eight axes.
- Android25 selected right-stick axes2/5 but never decoded analog trigger axes3/4. It now normalizes those triggers too, automatically when a unique bipolar rest layout is observed or through the explicit saved profile.
- Bipolar -1..1 axes convert to0..1; explicit zero-rest profiles remain supported. Learned layouts stay fixed when the right stick moves. Standard devices never reinterpret stick axes as triggers. Explicit direct/profile choices remain authoritative; no binding migration/reset.
- Controller diagnostics in Controls show current normalized L2/R2 percentages. Raw selected-device axes/button values are retained in the diagnostic state/title for investigation; no network telemetry.
- Main-menu tabs were absent from shoulder-tab navigation and initial focus landed on Close. The controller now starts at the selected Pokemon/Journey/Settings tab, supports D-pad focus plus confirm, and shoulders/triggers cycle these tabs.
- Controls uses L1/R1 for Keyboard/Controller and L2/R2 for action categories. Tab selection recognizes aria-selected and restores focus by stable data attributes after rendering. Draft/Save/Cancel/capture behavior is preserved.

Unit regressions cover early/hysteretic triggers, four six/eight-axis bipolar layouts, explicit zero-rest, stable right-stick interpretation and unchanged standard input. Browser regressions hold each trigger at20% with all six face/shoulder slots across standard shallow buttons and four Android layouts: all item/shortcut slots, zero ordinary skill leakage. Existing actual KO-only manual throws remain covered. Menu regression navigates actual Settings tabs via shoulders and D-pad/confirm, opens Controls and switches tabs/categories. Other controller/editor/handheld regressions still apply.

Device names, terrain approaches and inventories in tests are synthetic fixtures. Ambiguous zero-rest layouts cannot safely be guessed from static axes; the explicit profile is available. Arbitrary Android button orders or split-device drivers need actual device traces before adding a mapping. Hardware validation on RG Cube and other Android handhelds remains pending.

Exact commit/CI/publication evidence is recorded in HANDOFF/CODEX-NEXT after validation. No gameplay balance, save schema, sprite sizes or inventory density changes.
