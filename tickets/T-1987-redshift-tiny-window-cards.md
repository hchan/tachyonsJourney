---
id: T-1987
title: Keep five redshift cards inside a tiny window at the largest text
kind: bug
status: draft
chapter: ch10
parent: none
priority: low
size: S
model: sonnet
depends: []
files: [src/game/minigames/redshift/RedshiftGame.ts, src/game/minigames/redshift/RedshiftGame.test.ts]
---
## Goal
At 480x270 with the largest text, the five cards of round 2 are wider than the window: the first card starts left of the screen edge and "Chosen" is cut off. This happened before the card pictures of T-1958 as well.

## Acceptance
- [ ] In a headless browser at 480x270 with the largest text, every card of round 2 is inside the window and its words are not cut off.
- [ ] A test that fails without the change.

## Notes / DO NOT
Do not change the rules, the wording or the focus order.
