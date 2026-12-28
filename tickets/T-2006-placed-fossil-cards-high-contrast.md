---
id: T-2006
title: Keep placed fossil cards readable in high contrast
kind: bug
status: ready
chapter: ch08
parent: T-1970
priority: normal
size: S
model: sonnet
depends: [T-1996]
files: [src/game/minigames/fossils/FossilLayersGame.ts, src/game/minigames/fossils/FossilLayersGame.test.ts]
---

## Goal

A fossil card that has been placed fades its name and picture (`PLACED_FADE`), and still does in high contrast, where the name becomes dim grey on black. In high contrast, draw placed cards at full strength. The word "(placed)" already says the state.

## Acceptance

- [ ] A test that fails first: in high contrast a placed card's name and picture are not faded.
- [ ] Switching high contrast on and off mid-game updates cards already placed, both ways, also after a win.
- [ ] The normal look is unchanged.
- [ ] Pictures at 1280x720 and 640x360, opened and checked.

## Notes / DO NOT

- Seen in a T-1996 picture of a game switched to high contrast with two cards placed.
- DO NOT change rules, wording, hit areas or focus order, or fade a button's own opacity.
