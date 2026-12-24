---
id: T-1813
title: The ending screen starts with focus where the child is looking
kind: bug
status: ready
chapter: none
parent: none
priority: high
size: S
model: sonnet
depends: []
files: [src/game/scenes/EndingScene.ts, src/game/scenes/EndingScene.test.ts, src/game/scenes/EndingScene.restart.test.ts, docs/ACCESSIBILITY.md]
---
## Goal
The ending screen opens at its title but gives focus to "Try another ending", which is far below the window (at 1280x720 its top is at 1371 px). Seen in a real headless browser for three endings at four view settings: the focused button was never visible, so there is no focus ring to see, and Enter could press a button the child has not seen.

- On open, focus the `h1` title instead (`tabIndex = -1`, no outline needed, `preventScroll: true`). Keep the rule that an open dialog keeps its focus.
- The first Tab from the title must go forward into the screen's own controls.
- `ENDING_TEXT.journeyAbove` was written for focus on the button below the card. The card is now below the focus, but the line itself is drawn under the card, so no direction is true in both places. The line becomes "Your journey card is ready." Rename the key to `journeyReady`, and correct the comments that explain the old choice.
- Closing the journey card still focuses "Try another ending", now with scrolling allowed (as today). The friend line stays tied to that button with `aria-describedby`.
- `EndingScene.restart.test.ts`: the test near line 196 expects the title to keep focus when the card loads.
- `docs/ACCESSIBILITY.md`: the ending-screen paragraph says focus starts on the title, and that closing the journey card focuses "Try another ending".
- Update the comment "Focus starts here" on that `aria-describedby`.

## Acceptance
- Fails first: on open the title has focus, and neither button does.
- The title keeps its heading role and is not a Tab stop.
- `git grep -nE 'journeyAbove|journeyBelow' -- src` finds nothing.
- Gate green. a11y-ux-reviewer reviews it.
