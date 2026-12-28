---
id: T-2017
title: The spin pair game's words do not run into each other in a 440x248 window with the largest text
kind: bug
status: ready
chapter: ch01
parent: none
priority: low
size: S
model: sonnet
depends: []
files: [src/game/minigames/spinpair/SpinPairGame.ts, src/game/minigames/spinpair/SpinPairGame.test.ts]
---

## Goal

In a 440x248 window at the largest text size, `ch01.spin` draws the "Good. 1 of 4." line across the last line of the mission text. The scrolling text area between them is about 18px high.

Seen in headless Chrome while building T-2010, with and without its change.

## Acceptance

- [ ] A test that fails without the change.
- [ ] A picture at 440x248, largest text, after one right answer, shows the mission, the text area and the answer line without overlap.
- [ ] 480x270 and 1280x720 keep the arrow buttons clear of the Privacy link.

## Notes / DO NOT

- DO NOT change rules, wording or focus order.
