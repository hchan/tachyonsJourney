---
id: T-1824
title: The platformer button arrows stay inside their buttons at largest text on a large window
kind: bug
status: ready
chapter: none
parent: none
priority: low
size: S
model: sonnet
depends: [T-1823, T-1825, T-1836]
files: [src/game/minigames/platformer/PlatformerGame.ts, src/game/minigames/platformer/PlatformerGame.test.ts]
---
## Goal
In `ch03.game` and `ch08.game` at Text size largest, 1920x1080, the arrows on the Move left, Move right and Jump buttons are bigger than the buttons and spill out of them. The buttons are a fixed 72px square and the arrow font is `uiFont(1.75)`, which is 84px there. Seen before and after T-1807 in screenshots; `qa textmax` runs at 1280x720.

## Acceptance
- [ ] At largest text, 1920x1080, each arrow sits inside its button, checked by screenshot.
- [ ] A test that fails without the change.
