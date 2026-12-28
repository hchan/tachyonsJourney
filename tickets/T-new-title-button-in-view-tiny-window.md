---
id: T-new
title: The title shows the focused button together with the name in a very small window with large text
kind: task
status: draft
chapter: all
parent: T-1933
priority: low
size: S
model: sonnet
depends: []
files: [src/game/scenes/TitleScene.ts, src/game/scenes/TitleScene.test.ts]
---

## Goal
Since T-2018 the title opens with "Tachyon's Journey" in view at 480x270, but above normal text the focused Continue (or New game) starts below the bottom edge until an arrow key or Tab is pressed. The two-line name is 136px tall at every text size, and the space under the sound caption's line is 170px at large text and 142px at largest, against a 54px to 126px button. A smaller heading in very short windows is one way to make room for both.

## Acceptance
- [ ] At 480x270 the title opens with the name and the whole focused button in view at large text; say what fits at the two larger sizes.
- [ ] A test that fails without the change.

## Notes / DO NOT
DO NOT let a sound caption cover the name or a button (T-1991). DO NOT change layouts at 1280x720 and up.
