# Controller quantity keypad — candidate after Build 11

Owner: TV/handheld first. Focusing Mark's or depot's quantity field must never activate Android IME; confirm or click explicitly opens a numeric dialog. D-pad/left-stick navigate a 3×5 grid; confirm types a digit; Back cancels, OK applies only, and the separate transaction button remains mandatory. Clear, delete, Max, and cancellation use the same focus system. Mouse/touch can use the same buttons; physical number keys are accepted while the keypad is open. Readonly inputmode=none fields retain existing value/min/max and transaction guards. Horizontal movement outside the keypad moves focus instead of changing quantity. No save or native version changes.

Source review: HANDOFF.md and SOURCE-PORT.md explicitly state that natural Shiny rolls are not implemented and require owner's balance decision. Do not enable Shiny RNG until approved; verify species assets and capture/save/respawn guards before enabling.

Branch isolated from Build 11 publishing workflow. Browser regression updated for shop, storage, quantity cancellation, focus-only navigation and held transaction guards. CI and physical TV/Android validation remain pending.
