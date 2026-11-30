# Project rules

- Keep gameplay fully local: no server process, accounts, sign-in or mandatory network.
- Preserve save schema version 1, previous JSON imports and localStorage key `pokebbtk-standalone-v001`.
- Preserve mobile portrait/landscape controls and simultaneous joystick + skill touch.
- Keep development QA scenarios out of the production HTML. `node tools/build.mjs --qa` creates a separate QA file.
- Run `npm test` for logic changes. Run mobile browser checks for touch/layout changes; distinguish emulation from physical-phone verification.
- Preserve asset credits. Do not add credentials, original user databases, saves or private signing material.
- Use headless browser testing; do not control the user's mouse/keyboard or foreground apps.

- Preserve the owner's KO-first capture flow: wild Pokémon remain visibly fainted on the map and can only be caught after defeat. Never silently restore catching living Pokémon.
- Default trainer walks without a mount; use the original default trainer art rather than outfit 128 (Arcanine rider).
- Upper floors show loaded lower floors with a light gray tint; avoid restoring a solid black backdrop outside the current room.
- Keep five translucent circular quick-item slots separate from five combat skills; use the same real bag counts and persist assignments in save v1.
- Living and fainted Pokémon share the same ground shadow. Preserve integer output tile pixels and snapped camera projection on mobile.
- Minimap opens the local full terrain map. Fullscreen is an explicit Settings action; never force it at startup or reload mid-combat for updates.
- Bag, party and owned-Pokémon information are independent windows. Keep compact icon shortcuts and icon-only square skills; do not restore the permanent four-action button block.
- Capture UI requires an assigned ball slot and an explicit tap on a fainted Pokémon. Preserve original success/failure animations and reject living targets without consuming balls or starting combat.
- Pokédex entries unlock only after defeating that species, persisted in save v1/story; selection/ownership alone must not unlock them.
- Party button on the left opens six slots. Avatar/facing-pet action opens owned Pokémon information; browsing another member does not switch the active member.
- Auto combat is opt-in and never resumes from a save; check nearby shiny before any automatic cast/basic/pending hit and cancel on detection.
- Preserve eight-direction movement/pathfinding, corner collision guards, diagonal speed normalization and continuous movement interpolation.
