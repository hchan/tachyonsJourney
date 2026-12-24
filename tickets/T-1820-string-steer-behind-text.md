---
id: T-1820
title: Steering down in the string game keeps Tachyon clear of the text block
kind: bug
status: ready
chapter: ch12
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1822]
files: [src/game/minigames/string/StringGame.ts, src/game/minigames/string/StringGame.test.ts]
---
## Goal
Found while building T-1810. In `ch12.game`, Tachyon can be steered up to 220 game pixels below the string (`STEER_RANGE_PX`). The text block has a dark backing from T-1810, so a ball steered down behind it shows only dimly (screenshot at largest text, 1280x720, Down held). At normal text size the block is narrower, so this happens while the ball crosses the middle of the screen (worked out from the block and steering sizes, not screenshotted there).

Before T-1810 the ball went under the text of the block at the same place. T-1810 left the downward range alone, so that steering at normal size stays the same.

## Acceptance
- [ ] A test that fails without the change: with the text block laid out and Down held, the ball stays above the block.
- [ ] Screenshots at normal and largest text, 1280x720, with Down held.
- [ ] Gate green.

## Notes / DO NOT
- The upward range is already limited the same way, in `tachyonY()`.
- DO NOT change how beads are collected.
