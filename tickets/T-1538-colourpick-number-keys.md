---
id: T-1538
title: Ch04 colour-pick game gets number keys like the barcode game
kind: code
chapter: ch04-escape-into-the-vacuum
status: ready
priority: normal
size: M
model: sonnet
parent: none
depends: [T-1534, T-1541]
files: [src/game/minigames/colourpick/ColourPickGame.ts, src/game/minigames/colourpick/ColourPickGame.test.ts, src/story/chapters/ch04-escape-into-the-vacuum.ts, src/story/chapters/chapters-1-4.test.ts, src/game/minigames/ariaKeyshortcuts.contract.test.ts, docs/KEYBOARD.md]
---
## Goal
ColourPickGame binds no keys, so a keyboard player must Tab through every particle; ch04.barcode uses 1-4. Bind number keys 1..N to the particle buttons in on-screen order (ignore `e.repeat`, ignore while the shared miss panel is open, remove the listener on shutdown). Show the number visibly in an `aria-hidden` span and set `aria-keyshortcuts` on each button; keep accessible names unchanged (the QA bot matches them). Move `ch04.game` from the exempt map to the checked list in ariaKeyshortcuts.contract.test.ts. In ch04 howToPlay (~l.126-127) change only "Click or tap him" to "Click or tap him, or press his number key". Add the keys to docs/KEYBOARD.md (hand-edit the table, no prettier).
## Acceptance
- Fails first: a test that pressing the key for the right particle wins the round, and that each button's aria-keyshortcuts matches its key.
- Hint stays within the 30-word cap. The gate is green. Fails-first proof only in a copy under ~/.scratch, never in place.
