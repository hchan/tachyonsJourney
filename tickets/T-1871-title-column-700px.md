---
id: T-1871
title: The title's one-column layout does not fit a 700px window with a finished save
kind: bug
status: ready
chapter: none
parent: none
priority: low
size: S
model: sonnet
depends: []
files: [src/game/scenes/TitleScene.ts, src/game/scenes/TitleScene.test.ts, docs/UI-SCALE.md]
---
## Goal
Found while building T-1855. With a finished save (nine buttons) at normal text, a 1280x700 window shows the one-column layout with "Erase save" partly below the bottom edge, and the screen needs about 34px of scrolling. At 1280x699 the buttons wrap into rows and everything fits without scrolling. Heights a little above 700px are likely the same; only 700px was looked at.

## Acceptance
- [ ] With a finished save at normal text, every title button is in view without scrolling at 1280x700 and 1280x720, checked by screenshot.
- [ ] A test that fails without the change.
- [ ] Gate green.

## Notes / DO NOT
- The switch is `TITLE_BUTTONS_CSS` (`max-height:699px`), described in `docs/UI-SCALE.md` ("Title layout on short screens").
