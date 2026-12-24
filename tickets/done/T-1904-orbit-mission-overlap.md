---
id: T-1904
title: Keep the orbit fact off the Mission text in the timing game in small windows
kind: bug
status: dropped
chapter: ch06
parent: none
priority: low
size: S
model: sonnet
depends: []
files: [src/game/minigames/timing/TimingRingGame.ts, src/game/minigames/timing/TimingRingGame.test.ts]
---
## Goal
At 640x360 (1280x720 at 200% zoom) with the largest text, the last line of the Mission and the first line of the orbit fact are drawn over each other, so neither can be read.

## Seen
Headless Chrome screenshots taken during T-1892, after winning the game, both when the game was opened at 640x360 and when the window was changed to it after the win. Not checked before the win, at other window sizes or at normal text size.

## Acceptance
- [ ] At 640x360 with the largest text, the Mission and the fact do not overlap, before and after the win.
- [ ] A test that fails without the change.
- [ ] Gate green.

## Notes / DO NOT
- DO NOT change any wording.

## Dropped

Duplicate of T-1911, which also covers the state before the win.
