---
id: T-1800
title: The mission line stays clear of the Menu and Hint buttons at large text
kind: bug
status: ready
chapter: none
parent: none
priority: high
size: S
model: sonnet
depends: [T-1791]
files: [src/game/minigames/MiniGameScene.ts, src/game/minigames/MiniGameScene.test.ts]
---
## Goal
At the largest text size (1280x720) the mission line in every mini-game runs under the Menu and Hint buttons. In the ratio game "dark matter for" is hidden. The line has only `padding:0 24px`.

- Give the line side padding that scales with `--ui-scale` and clears both buttons, the same on both sides so it stays centred.
- `MISSION_CLEAR` must still clear the line when it wraps to one more line. If it does not, stop and report which missions wrap past it.

## Acceptance
- Fails first: a test for the scaled padding.
- Screenshots of the longest mission at normal and largest text, 1024 and 1280 wide, show the whole line.
- Gate green.
