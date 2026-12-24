---
id: T-1916
title: The fossil game's focus ring is not cut off at the largest text
kind: bug
status: ready
chapter: ch08
parent: none
priority: low
size: S
model: sonnet
depends: [T-1907]
files: [src/game/minigames/fossils/FossilLayersGame.ts, src/game/minigames/fossils/FossilLayersGame.test.ts]
---

## Goal

Found while building T-1907. In `ch08.fossils` at the largest text, the scrolling boxes clip part of the focus ring (3px wide, 2px off the button) when a button is scrolled to the edge of its box:

- 640x360: up to about 5px on the lower rock layer buttons.
- 900x506 and 1280x720: about 3px on some fossil cards.

Both are the same as before T-1907. The numbers come from scrolling each button into view and comparing its edges with the clipping box.

## Acceptance

- [ ] With the keyboard, every layer button and fossil card shows its whole focus ring at 640x360, 900x506 and 1280x720, largest text.
- [ ] A test that fails without the change.
- [ ] Gate green.

## Notes / DO NOT

- DO NOT change any wording or the order of the cards.
- Layouts at normal text size look the same as before.
