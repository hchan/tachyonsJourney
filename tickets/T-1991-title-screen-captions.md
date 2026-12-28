---
id: T-1991
title: Sound captions can be read over the title screen
kind: bug
status: ready
chapter: all
parent: T-1933
priority: low
size: S
model: sonnet
depends: []
files: [src/game/ui/SoundCaption.ts, src/game/ui/SoundCaption.test.ts, src/game/scenes/TitleScene.ts, src/game/scenes/TitleScene.test.ts]
---

## Goal
A sound caption sits at `z-index: 4`, under the title screen (10), so a caption that shows there cannot be read. T-1976 lifted the caption over the choice, ending and fact card screens only.

## Acceptance
- [ ] A caption is readable over the title screen.
- [ ] It does not cover the game's name or a button, at 1280x720 and at 640x360 and 480x270 with the largest text, and it never takes a click.
- [ ] A test that fails without the change.

## Notes / DO NOT
- DO NOT change caption wording or the live region.
- Only raising the caption is not enough: measured in T-1976, raised above the title screen it would lie on "Tachyon's Journey" at 640x360 and 480x270 with the largest text, and on New game at 480x270.
- `SCREEN_CSS` in `SoundCaption.ts` shows how the other full screens leave the caption its line.
