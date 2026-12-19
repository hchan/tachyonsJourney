---
id: T-1557
title: Star Kitchen picked tile looks different from the focused tile
kind: feature
chapter: ch02-lost-and-alone
status: ready
priority: normal
size: S
model: sonnet
parent: none
depends: []
files: [src/game/minigames/kitchen/StarKitchenGame.ts, src/game/minigames/kitchen/StarKitchenGame.test.ts]
---
## Goal
The picked tile (4px #ffee88 outline) and the keyboard focus ring (3px #ffe14d) look the same, and in high contrast every tile background is black. Give the picked tile a shape cue: a visible aria-hidden "✓" before its text and a white dashed outline, and end its aria-label with ", picked".
## Acceptance
- Fails first: a picked tile shows the ✓, and its label ends ", picked"; both checked with `data-high-contrast="true"` set as well.
- Unpicking removes both.
- The gate is green.
