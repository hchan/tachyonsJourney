---
id: T-0242
title: Story and set-piece overlays mount in the UI root
kind: feature
status: ready
chapter: none
size: S
model: sonnet
depends: [T-0240, T-0067]
files: [src/game/ui/DialogueBox.ts, src/game/ui/DialogueBox.test.ts, src/game/scenes/StoryScene.ts, src/game/scenes/setpieces/BigBangScene.ts, src/game/scenes/setpieces/BigBangScene.test.ts, src/game/ui/FactCardView.ts, src/game/scenes/ResultScene.ts, src/game/scenes/ResultScene.test.ts, src/game/scenes/EndingScene.ts, src/game/scenes/EndingScene.test.ts]
---

## Goal
Resolution QA (T-0210, docs/qa/resolutions.md) found DOM overlays positioned against the window, not the canvas box. Plan: one .ui-root per game tracking the canvas box (reuses createStageFrame), CSS vars --ui-scale (canvas CSS width/1280 clamped 0.75..3), --stage-w, --stage-h on the root and html. Mount DialogueBox, Big Bang skip and caption, fact card, result and ending overlays through uiRootFor; position fixed -> absolute; dialogue box at the bottom of the frame; sizes use --ui-scale; each overlay opts in to pointer-events:auto. Teardown unchanged (restart twice safe).

## Acceptance
- [ ] Tests assert parent is .ui-root and position is not fixed; they fail today.
- [ ] Buttons stay clickable (pointer-events auto asserted).
- [ ] three-disposal-reviewer clean. Gate green.
