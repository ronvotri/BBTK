# Project rules

- Keep gameplay fully local: no server process, accounts, sign-in or mandatory network.
- Preserve save schema version 1, previous JSON imports and localStorage key `pokebbtk-standalone-v001`.
- Preserve mobile portrait/landscape controls and simultaneous joystick + skill touch.
- Keep development QA scenarios out of the production HTML. `node tools/build.mjs --qa` creates a separate QA file.
- Run `npm test` for logic changes. Run mobile browser checks for touch/layout changes; distinguish emulation from physical-phone verification.
- Preserve asset credits. Do not add credentials, original user databases, saves or private signing material.
- Use headless browser testing; do not control the user's mouse/keyboard or foreground apps.
