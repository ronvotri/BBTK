# RG Cube square viewport and Chrome controller compatibility —2026-12-06

Owner report: square handheld UI raised/misaligned, and RG Cube's built-in controller not working in Chrome although Pokémon Chuyển Sinh accepts it. Latest correction: **keep the proportions of the supplied RG Cube reference and two six-wide rows**, only bring the dock down near the edge. Do not replace those rows with a three-column grid or enlarge the icons.

## Changes

- Square/near-square visual viewports (.8–1.25 aspect, up to900 CSS pixels) override the portrait132px raised dock with the original12px/safe-area bottom inset. Six skills and six item slots preserve the reference proportions (44px at640 CSS px, capped at44), ordering and separate horizontal rows. This avoids interpreting a high-DPR320/360 CSS viewport as though it were640px and filling the screen with large controls. The touch stick stays bottom-left, with clear space to the right-hand dock; header/quest/toast proportions follow that same square reference.
- Removed the hard `mapping !== 'standard'` rejection. The Gamepad API may return usable buttons/axes with an empty mapping; this is a layout hint, not disconnection. Standard Xbox/Switch/PS paths keep their original indexes and labels.
- New bounded input reader handles raw/numeric button formats, optional Android hat axes, non-finite inputs, and active-device selection when an idle first virtual controller would otherwise monopolize input.
- Auto recognizes the common six-axis layout when both trigger axes are observed resting at-1 and retains that interpretation while they are pressed. Alternate right-stick axis profiles can be explicitly chosen in **Settings → Controls → Controller**, with the existing Save/Cancel draft workflow and save1. Standard mappings are never reinterpreted as raw analog triggers.
- Removed the continuous `document.hasFocus()` gate: some visible mobile Chrome pages report it unreliably. Actual window blur/hidden/focus events still reset movement and require neutral input; background controls remain stopped.
- Controller settings show the API-reported device name, mapping and button/axis counts. This information is displayed as text and is not imported from or written into a player database.

## Verification scope

`tests/gamepad-input.cjs` covers raw and standard layouts, numeric buttons, common-six-axis inference/held-trigger stability, manual overrides, D-pad hats and active-device choice. `tests/handheld-browser.cjs` checks320×320,360×360,393×360,480×480,640×640,720×720 and360×300: all12 slots/header within the viewport, reference-proportional icon sizes and a dock no wider than60% of the viewport, six slots per row, dock near bottom, and joystick separation. The new viewport cases use devicePixelRatio2. It exercises a simulated mapping-empty Android pad as the second device, real source-map movement/skill input, unreliable hasFocus, actual blur/focus, axis draft/save/reload and diagnostic text.

Controller and editor regression suites additionally retain six skills/items, R3/Other, ZL/ZR layers, L3 party selection, cursor, flight, manual capture, key remaps and cancellation. These are headless browser/API fixtures. **The physical RG Cube and its actual Chrome descriptor have not been inspected**, so this is not hardware certification or proof that every firmware/browser input mode works.

Runtime88b147198022d864a167168488bb8e3fd6d476c3 passed npm test/all75 local Chrome browser suites and [CI25](https://github.com/ronvotri/BBTK/actions/runs/47546723081). Preview2d0ae904 and productionec61f419 pass actual-host layout/controller/editor checks;23 public file hashes match the build. An isolated synthetic old cached save1 keeps43210 coins/Pikachu33/rawHP87, explicit worker update and offline reload pass; live HP88.209 is ordinary safe-zone regeneration. [Validation](generated/handheld-input-validation-036.json). No private player save, main merge/version/tag change. Later documentation commits do not change this runtime.

![Headless Chrome CSS360×360 / DPR2; not a physical device capture](previews/handheld-square-036.png)

## R3 follow-up —2026-12-06

R3 now arms Other and executes at the current virtual-cursor map position on the same edge-triggered press. It does not merely toggle the mode. Inside menus/dialogues (including L3 quick-party), R3 clicks the control under the cursor without arming Other. An already-selected Blink/rope field mode is preserved for that click. Holding does not repeat; left-trigger+R3 retains the field-command menu, and right-trigger quick-click/item chords remain available. The browser regression checks same-press execution, held suppression and a real modal button click. Physical RG Cube verification remains pending.

## Owner UI cleanup after Build 9
Removed raw axis-profile selector, device trace, recorder, raw watch and native diagnostic dialog from production control editor. Existing stored profile overrides remain compatible; defaults still auto-detect. Keep real enable/family/deadzone/binding controls and live button highlights. Vertical D-pad/left-stick traverses all visible interactive controls (including textarea/summary), horizontal retains spatial selection and value changes. Stable focus selectors restore nested remap rows after rebuilding; idle menu polling validates only the current control rather than enumerating the whole UI. Android MotionEvents still pass through WebView, but redundant native diagnostic JS injection stops; key trigger changes, device changes, focus and heartbeat remain. This reduces work independent of lighting. New browser regression replaces obsolete recorder QA; existing menu/transaction/remap tests remain. Physical FPS not measured.
