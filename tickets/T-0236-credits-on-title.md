---
id: T-0236
title: Credits button on the Title opens the CreditsPanel
kind: feature
status: ready
chapter: none
size: S
model: sonnet
depends: [T-0176, T-0134]
files: [src/game/scenes/TitleScene.ts, src/game/scenes/TitleScene.test.ts]
---

## Goal
Add a Credits button to the Title DOM section that opens CreditsPanel; focus returns to the button on close; listeners and the panel go on shutdown (restart twice safe).

## Acceptance
- [ ] Clicking Credits opens the panel; Escape closes it and focus returns.
- [ ] Restarting the Title twice leaves one button and no stray listeners.
- [ ] Gate green.
