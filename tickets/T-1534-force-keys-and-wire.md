---
id: T-1534
title: Force game shows its number keys and a thicker wire in high contrast
kind: code
chapter: ch09-smartest-man
status: ready
priority: normal
size: S
model: sonnet
parent: none
depends: []
files: [src/game/minigames/force/ForceGame.ts, src/game/minigames/force/ForceGame.test.ts, src/game/minigames/ariaKeyshortcuts.contract.test.ts]
---
## Goal
- ch09.force howToPlay promises keys 1 to 6, but the buttons only say Up, Down, etc. Put a visible key number before each label in an `aria-hidden` span (e.g. "1 Up"), and set `aria-keyshortcuts="1"`..`"6"` on the buttons in the order the key handler uses. Move `ch09.force` from the exempt list to the checked list in ariaKeyshortcuts.contract.test.ts. Keep the button's accessible name (Up, Down, ...) unchanged; the QA bot matches on it.
- In high contrast the wire and the field marks are both 3 px white (ForceGame.ts ~l.192-195, 234-242). Draw the wire 6 px yellow (0xffff00) in high contrast; field marks stay 3 px white.
- No approved text changes.
## Acceptance
- Fails first: tests that each answer button has aria-keyshortcuts 1-6 matching the key it answers, and that high contrast draws the wire with a different width/colour than the field marks.
- The gate is green. Fails-first proof only in a copy under ~/.scratch, never in place.
