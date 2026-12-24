---
id: T-1860
title: The ending screen waits before announcing the journey card
kind: bug
status: ready
chapter: ch12
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/scenes/EndingScene.ts, src/game/scenes/EndingScene.test.ts]
---
## Goal
On a repeat visit to the ending screen, the status line is added and then filled almost at once, because the code it waits for is already loaded. A screen reader can miss text that arrives together with its live region. Leave a short gap (about 150 ms) first.

## Acceptance
- [ ] A test that fails first: with the card mounted on a repeat visit, the status is empty at first and has the text after the gap.
- [ ] Tests that closing the card or leaving the scene cancels the timer, across two restarts, and that a newer message is not overwritten.
- [ ] Gate green.

## Notes / DO NOT
- DO NOT change any wording.
