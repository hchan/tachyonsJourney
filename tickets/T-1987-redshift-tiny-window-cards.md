---
id: T-1987
title: Keep five redshift cards inside a tiny window at the largest text
kind: bug
status: ready
chapter: ch10
parent: none
priority: low
size: S
model: sonnet
depends: [T-2008]
files: [src/game/minigames/redshift/RedshiftGame.ts, src/game/minigames/redshift/RedshiftGame.test.ts]
---
## Goal
At 480x270 with the largest text, the five cards of round 2 are wider than the window: the first card starts left of the screen edge and "Chosen" is cut off. This happened before the card pictures of T-1958 as well.

A missed Check also moves the cards in the stacked layout, because a marked card's border is 4px thicker than a plain one. Seen in the pictures for T-2008:
- 480x270 with the largest text, normal and high contrast: the card row of round 1 starts at x = -9, so the first card's left border and the edge of "Chosen" are cut off.
- 640x360 in high contrast: the column gains a scrollbar after the miss and the cards shift by up to 13px.

## Acceptance
- [ ] In a headless browser at 480x270 with the largest text, every card of round 2 is inside the window and its words are not cut off.
- [ ] A test that fails without the change.
- [ ] At both sizes, a missed Check leaves every card inside the window, and at 640x360 it adds no scrollbar.

## Notes / DO NOT
Do not change the rules, the wording or the focus order.
Keep the thick dashed mark, the chosen card's ring and the keyboard focus outline distinct.
