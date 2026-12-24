---
id: T-1899
title: The ch06.game mission line does not print over the game's words at 640x360 and the largest text size
kind: bug
status: dropped
chapter: ch06
parent: none
priority: normal
size: S
model: sonnet
files: [src/game/minigames/timing/TimingRingGame.ts, src/game/minigames/timing/TimingRingGame.test.ts]
---
## Goal
Seen in T-1849's screenshots: at 640x360 and the largest text, the mission line of `ch06.game` runs down into the words below it, and both are unreadable where they cross. The words also reach behind the Privacy link.

## Acceptance
- [ ] At 640x360 and the largest text, the mission line and the game's words do not overlap, and every word can be read (scrolling is fine). Checked by screenshot.
- [ ] 900x506, 1024x768 and 1280x720 are no worse than before.
- [ ] A test that fails without the change. Gate green.

## Notes / DO NOT
- DO NOT change any wording.

## Dropped

The same fault is filed by T-1856, with its test-suite entries.
