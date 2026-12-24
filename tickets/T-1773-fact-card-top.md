---
id: T-1773
title: Fact cards open at the top and never clip
kind: bug
status: ready
chapter: none
parent: none
priority: high
size: S
model: sonnet
depends: []
files: [src/game/scenes/ResultScene.ts, src/game/scenes/ResultScene.test.ts]
---
## Goal
The fact-card column uses `justifyContent: 'center'` with `overflowY: 'auto'`, so a tall card (large text, or the recap card) is cut off above the top and cannot be scrolled to. Focusing the button at the bottom then scrolls further down.

- Use `'safe center'`, as `TitleScene.ts` does.
- Focus the button with `{ preventScroll: true }`, and set the root's `scrollTop` to 0 each time a new card is shown.
- Focus order, live line and button behaviour do not change.

## Acceptance
- Fails first: the root uses `safe center`; each render focuses with `preventScroll: true` and puts `scrollTop` back to 0.
- Gate green, including build. a11y-ux-reviewer runs after landing.
