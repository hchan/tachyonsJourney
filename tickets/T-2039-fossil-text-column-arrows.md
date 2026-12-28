---
id: T-2039
title: Arrow keys scroll the fossil text column when it has the focus
kind: bug
status: draft
chapter: ch08
parent: T-1933
priority: low
size: S
model: sonnet
depends: [T-2033]
files: [src/game/minigames/fossils/FossilLayersGame.ts, src/game/minigames/fossils/FossilLayersGame.test.ts]
---

## Goal

Seen in headless Chrome while building T-2033: at 640x360 with the largest text (two columns) the text column is 75px tall
with 577px of words. After a wrong stack only two lines of the hint show. Shift+Tab from the top layer puts the focus on the
text column (Chrome makes a scrolling box focusable), but ArrowDown does not scroll it: the focus jumps back to a layer.

## Acceptance

- [ ] With the text column focused in two columns, the arrows scroll it (real keys, 640x360 with the largest text).
- [ ] Arrows from a layer or a card move the focus as before. A test fails without the change.

## Notes / DO NOT

- PageDown, Space and the mouse wheel were not tried. Do not change the rules, the wording or the layout.
