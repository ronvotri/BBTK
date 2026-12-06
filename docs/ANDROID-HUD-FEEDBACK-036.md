# Android handheld HUD and immersive fullscreen — 2026-12-06

Owner device feedback, independent gameplay branch. No map data, save schema, game version, signing keys, release feed or published artifacts changed.

- Android Activity starts immersive by default, hides status/navigation bars with the API30+ insets controller (legacy flags on API26–29), uses only real cutout safe padding while immersive, reapplies on resume/focus. Explicit fullscreen exit stays in effect during that Activity; web and Windows defaults are unchanged. Native bridge reports the initial setting.
- Android launcher uses an adaptive icon with the existing BBTK art and 11% foreground inset. This avoids the additional launcher legacy-icon wrapper and increases visible artwork. Original web/PC artwork remains unchanged; exact visual size depends on launcher mask.
- Square/near-square HUD skill/item slots and matching adjacent controls are 120% of previous dimensions (44→52.8 CSS px at 640). Header/joystick unchanged; actual non-overlap tests retained and dock width bound updated to accommodate scaling.
- RT/R2 item button hints hidden on the normal controller HUD, visible only in the held item layer. Keyboard/touch operation and counts unchanged.
- LT/L2 positional second shortcut now opens active Pokémon information. L3 remains quick party selection, keyboard T still opens party. Six LT tiles have SVG icons, including standalone map/info icons. Configuration labels match dispatch.

Validation: all changed JS files and test files parsed in isolation; browser/Android instrumented tests added/updated. Full CI and device visual verification pending. APK not yet built or published.

## Candidate build

Internal candidate build8 (game remains0.1.35) is separate from live build7. Native CI now accepts pushes on the independent feedback branch, retains the permanent signer and tests install-over8→9. Publication remains explicit and is restricted to the integration branch. No public update feed changes or release assets on this candidate branch.

## 2026-12-07 CI follow-up

Build8 native workflow 47649823018: Windows and Android jobs PASS, including native Android instrumentation; verify job failed on the new held-RT pseudo-element assertion after preceding handheld layout and shortcut tests passed. Chromium blockifies absolutely positioned inline-flex pseudo-elements to computed display:flex. Reproduced isolated CSS behavior on Chromium: skills none → items flex (RT+A content and positive width/height) → skills none. The regression now accepts both computed flex forms while requiring all six labels, exact assigned content, positive pseudo-element geometry and visible parent width. Idle and release hiding checks remain. Production runtime is unchanged in this follow-up; full exact-head CI must pass before publication. No public feed or release assets updated.

## Owner-approved Build 8 release — 2026-12-07

Owner explicitly requested publication after fixes, to exercise in-app Android update from live build7. Exact fixed candidate parent: cde90543b87b1439a5ce3be853b506fad58f2c12. Release branch: integration/cloud-gameplay-036-build8-approved-20261207. Existing native workflow runs all verification, Windows, and Android jobs; metadata/publication depends on all succeeding. A one-shot push authorization is restricted to the exact branch, parent, and release commit message, leaving ordinary manual approval unchanged. Signed existing feed and permanent APK certificate are retained; public assets are only appended via the existing digest-checked publisher, never replaced. Game remains0.1.35. No main/tag/Web deployment, Map Sync changes, or private signing material. Full exact-head CI and live feed8 are pending, not claimed as passed/published. Once the public feed reads build8, owner can check in app, download, safe-save, and install over build7 without uninstalling. Physical RG Cube update still requires owner testing.

Release workflow syntax correction: first one-shot run 47681797314 failed before starting any jobs (YAML plain-scalar colon). Folded conditional, updated exact-parent/message guard, and retained all QA dependencies and signing checks. No package/feed was published by the invalid run.
