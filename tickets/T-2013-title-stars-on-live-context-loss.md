---
id: T-2013
title: Title shows its star field when the 3D context is lost while it is open
kind: bug
status: ready
chapter: all
parent: T-1933
priority: low
size: S
model: sonnet
depends: [T-1977]
files: [src/game/scenes/TitleScene.ts, src/game/scenes/TitleScene.test.ts]
---

## Goal
T-1977 draws the star field when the Title opens with the 3D context already lost. If the context is lost while the Title is open, the host hides its canvas and nothing takes its place until the context is restored. Story scenes fade in stars after 2 s (`watchContextLoss` in `src/game/scenes/storyStage.ts`). Found by reading the code; not reproduced.

## Acceptance
- [ ] A context that stays lost while the Title is open (a first loss, or another loss after a restore) leaves a star field, faded in rather than cut.
- [ ] The planet shows again once the context is back, and nothing is left behind on shutdown.
- [ ] A test that fails without the change.
