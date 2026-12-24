---
id: T-1776
title: Platformer buttons work from the keyboard and screen readers
kind: bug
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/platformer/PlatformerGame.ts, src/game/minigames/platformer/PlatformerGame.test.ts]
---
## Goal
The Move left, Move right and Jump buttons only listen for pointer events, so Enter, Space or a screen-reader click on a focused button does nothing useful. Space on a focused Hint button also makes the player jump.

- Move buttons: holding Enter or Space holds the direction, and keyup or blur lets go, as `hold()` in `ZoneBandGame.ts` does. A click with no pointer or key press (a screen reader) gives a short timed step, on the scene clock.
- Jump button: click queues one jump. A pointer press must not queue two.
- The game's own Space handler ignores a press while focus is on any button other than Jump. Up, W and the arrow keys are unchanged.

## Acceptance
- Fails first: Enter held on Move left moves left and keyup stops; a bare click on Jump jumps once; Space with Hint focused does not jump.
- Blur, pause and shutdown release every held direction; no timer or listener survives shutdown.
- Gate green, including build. a11y-ux-reviewer runs after landing.
