---
id: T-1840
title: Title buttons are cut off at both sides at 960x540 when a save exists
kind: bug
status: draft
chapter: none
parent: none
priority: high
size: S
model: sonnet
depends: []
files: [src/game/scenes/TitleScene.ts, src/game/scenes/TitleScene.test.ts]
---
## Goal
Seen in the T-1829 headless screenshots (960x540, normal text, a save that has a chapter to continue): the Title buttons wrap into four columns that are wider than the window. "Continue: Chapter 8, From dinosaurs to mammals" is cut off on the left, "Credits" and "Erase save" on the right, and a horizontal scrollbar shows. It looked the same before the T-1829 change. Keep every button fully reachable.

## Acceptance
- [ ] A test that fails without the change.
- [ ] Headless screenshots at 960x540 and 844x390 with a save: every button is inside the window, or can be scrolled fully into view.
- [ ] 1280x720 looks as it did before.
- [ ] Gate green.

## Notes / DO NOT
- The wrap rule comes from T-1418 and is described in `docs/UI-SCALE.md` ("Title layout on short screens").
- Buttons stay at least 44px.
