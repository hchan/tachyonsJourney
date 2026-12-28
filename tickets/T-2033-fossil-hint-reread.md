---
id: T-2033
title: Fossil hint can be read again with the keyboard in tiny windows
kind: bug
status: ready
chapter: ch08
parent: T-1933
priority: low
size: S
model: sonnet
depends: [T-2029]
files: [src/game/minigames/fossils/FossilLayersGame.ts, src/game/minigames/fossils/FossilLayersGame.test.ts]
---

## Goal

Two small gaps found by reading the code in the T-2029 review, not reproduced in a browser:

- After Tab moves on from the hint, Shift+Tab does not go back to it, so it cannot be read again with the keyboard.
- `holdHint()` checks the hint's top but not its bottom. A hint taller than the view, with the layers beside it, would keep
  the focus on a layer, and the arrows would not scroll to the rest of the hint.

## Acceptance

- [ ] Each gap is reproduced in headless Chrome first; one that cannot happen is reported and left alone.
- [ ] While the hint is held, Shift+Tab from the first layer goes back to it at 480x270 with the largest text.
- [ ] Windows where the hint and the layers fit behave as before. Tests fail without the change.

## Notes / DO NOT

- Do not change the rules, the wording or the layout.
