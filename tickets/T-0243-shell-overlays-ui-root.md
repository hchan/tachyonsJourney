---
id: T-0243
title: Shell overlays (Menu, title section, chapter select, confirm) use the UI root
kind: feature
status: draft
chapter: none
size: S
model: sonnet
depends: [T-0240, T-0230, T-0134, T-0236]
files: [src/game/ui/PauseMenu.ts, src/game/ui/PauseMenu.test.ts, src/game/shell.ts, src/game/shell.test.ts, src/game/scenes/TitleScene.ts, src/game/scenes/TitleScene.test.ts, src/game/ui/ChapterSelectPanel.ts, src/game/ui/ConfirmDialog.ts]
---

## Goal
Resolution QA (T-0210, docs/qa/resolutions.md) found DOM overlays positioned against the window, not the canvas box. Plan: one .ui-root per game tracking the canvas box (reuses createStageFrame), CSS vars --ui-scale (canvas CSS width/1280 clamped 0.75..3), --stage-w, --stage-h on the root and html. Menu button mounts in .ui-root (absolute, top-right of the picture), title section fills the frame, HIT becomes HIT_CSS. Modal dialogs stay viewport-centred but scale. Fixes Menu under the rotate hint on portrait phones.

## Acceptance
- [ ] Test: Menu button parent is .ui-root, position absolute; fails today.
- [ ] Title restart twice leaves one section. Gate green.
