# BBTK Build 32 internal release candidate — 2026-12-14

Owner continuation: finish PvE and QA, then prepare a tested all-platform candidate rather than wait for every LAN/AI skill. No production deploy or public feed activation in this workflow.

- Version 0.1.35, internal Build 32, existing app ID/certificate and signed schema2 update channel.
- Pinned gameplay checkpoint `57c72f7f1bb9f0ef84395f8c0f7270ccf2c5a6ea` (PR #150). Verified ancestry from signed Build31 commit `076cb3a8c8a07754d58c82d2df9d8456ff2b5163`, 62 commits ahead, no assets/native diff in GitHub comparison. Candidate CI verifies the exact source and asset/native diff again and validates actual signed predecessor; fail closed if feed changed.
- CI #507 verified Node/browser steps, installed Kanto coverage 150/151; 784/1750 active and 210/780 passive LAN/AI slots; 189/189 referenced asset sheets. Ditto Transform not yet supported by shared PvP. Legendary birds currently have only Sand Attack (raw installed fallback), no original registered monster definition. Mew/Mewtwo raw Psychic only; full legendary learnsets need separate evidence/design. Do not advertise all skills or PvP as complete.
- Mortal Gas Weezing/Shiny Weezing registered PvE route and real damage/status test; CI #510 logic PASS, browser pending at candidate creation. Jynx/Shiny Jynx Frost Breath no matching source trigger, retain disabled without invented proc. #508 browser pending at creation.
- Candidate workflow copied from successful Build31 packaging workflow, updated identity/predecessor, fresh full current Node and browser suite (no stale test reuse), same Web payload for parallel Windows/Android, real install-over previous Build31 and save/launcher QA, native artifact digest parity stage. No public writes, no main merge, no update activation.
- Web/native public delivery and exact live feed verification are separate later release gates. Physical handheld performance unverified.

