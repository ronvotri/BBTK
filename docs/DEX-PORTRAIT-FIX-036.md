# Portrait Pokédex regression — 2026-12-04

Owner screenshot: visible list collapsed to a shallow horizontally scrolling strip, large unused portrait dialog area. Source review: src/mobile.css still forces #dexList height/min-height76px and button min-width124px. Later src/pokemon-size.css switches to a three-column grid but does not reset these legacy constraints. The existing movement-dex test verifies visibility/detail navigation, not full list geometry.

Fix only the obsolete mobile CSS: remove the fixed strip and card minimum width, let the portrait list flex into the body, prevent horizontal overflow and allow vertical touch scrolling. Keep the newer detail, landscape, discovery, and filter behavior. No save or renderer/size/movement/key/GM change. No private save or uploaded screenshot in the repo.

New browser regression: tests/dex-portrait-browser.cjs. Fresh portrait 320x568,390x844,430x932; full 151-entry list, two complete rows, no overlap/overflow, vertical scroll to the last entry, CDP touch swipe at390, locked/unlocked detail/back, discovered filter, portrait/landscape rotation and close. Uses synthetic defeated flags and headless Chromium, not a physical phone. Run after npm test/build; do not declare PASS until CI result. No web deployment. Review/cherry-pick this isolated UI commit separately from Cloud's quest ledger.
