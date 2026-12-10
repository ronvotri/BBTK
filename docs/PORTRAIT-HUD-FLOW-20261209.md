# Owner portrait HUD feedback, 2026-12-09

Independent BBTK candidate from exact PC single-package staging head 45d557cb8f4464387e72b987f94ce7cce757bfbf. Do not interrupt Build 19 staging or publish from this branch. Owner screenshot shows a high top inset, party/target/toast collisions, unreadable pale yellow queued-cast text, and disconnected Other/Auto controls.

- Keep map fullscreen; minimize top/edge padding without obscuring camera cutout. Native Android may supply exact top cutout rectangles in CSS pixels. Only allow a clear corner above the conservative inset with matching viewport and complete geometry; unknown/stale/corner cutouts retain full safe inset.
- Portrait HUD: real left stack follows the measured bottom of ally + party. Target, toast, tracked quest, loot use flow and bounded height above combat dock. Pointer events remain restricted to interactive elements. Other orientations retain the original absolute children via display:contents.
- Dark amber on opaque light amber for queued cast, including other orientations. Keep existing status text and skill actions.
- Keep six quick items and six skills; Other/Auto sit directly under skills in right-aligned row, joystick stays lower left. Preserve travel and gamepad layers, simultaneous touch, square and landscape.
- No gameplay/map/save/asset/economy/version changes. Browser layout, contrast, safe-cutout fallback, multitouch and rotation tests plus native Android compile/lint required. Physical phone not verified. Integrate only after exact current Build 19 staging/release status is checked.
