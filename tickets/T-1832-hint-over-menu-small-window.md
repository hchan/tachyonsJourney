---
id: T-1832
title: The Hint button stays off the Menu button on a small window
kind: bug
status: ready
chapter: all
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/MiniGameScene.ts, src/game/minigames/MiniGameScene.test.ts]
---
## Goal
At a small window the mini-game Hint button covers the lower part of the Menu button. Seen while checking T-1816, in `ch08.fossils`, Text size normal: at 960x540, Menu spans y 8-52 and Hint y 39-83; 900x506 looks the same. At 1280x720 they only touch.

The Hint button's `top` is `calc(3.25rem*var(--ui-scale,1))` (`MiniGameScene.mountHintButton`). The likely cause is that `--ui-scale` is below 1 on a small window while the Menu button keeps its 44px minimum (not checked).

## Acceptance
- [ ] At 960x540, the Hint button and the Menu button do not overlap, checked by screenshot.
- [ ] A test that fails without the change.

## Notes / DO NOT
- Other mini-games share this button; only fossils was looked at.
