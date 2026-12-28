---
id: T-2069
title: At 400% zoom the Big Bang caption goes under Skip and Menu
kind: code
status: dropped
chapter: ch01
parent: none
priority: low
size: S
model: sonnet
depends: [T-2060]
files: [src/game/scenes/setpieces/BigBangScene.ts, src/game/scenes/setpieces/BigBangScene.test.ts]
---
## Goal
In a 320x180 window (a 1280x720 window at 400% zoom) with the largest text, the caption "THE BIG BANG" wraps to two lines of 60 px. The top of the first line is under Skip, Menu and the sound caption, and the Privacy link covers the end of the second. Before T-2060 it was one line, cut off at both sides.

## Acceptance
- [ ] In a 320x180 window with the largest text, all of the caption can be read: neither Skip nor Menu covers it.
- [ ] The caption at 400x720, 427x240 and 1280x720 stays as large as it is now.

## Notes / DO NOT
- One option is to cap the font by the window height, as `SHORT_FONT` in `src/game/ui/SoundCaption.ts` does.
- The Privacy link overlap is also in T-2058.

## Dropped
Merged into T-2058, which changes the same caption in the same two files.
