---
id: T-0902
title: Loading screen shows DOM progress text that screen readers can read
kind: feature
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/scenes/PreloadScene.ts, src/game/scenes/PreloadScene.test.ts]
---
## Goal
While assets load, the only thing on screen is a canvas bar (`PreloadScene.ts` ~56-66), with no text a screen reader or zoom can use. That breaks "readable text is DOM text". Add a DOM `role=progressbar` element with the label "Loading the universe..." (draft for owner) that updates on PROGRESS.
## Acceptance
- [ ] A new test fails first: after `preload()`, the ui root holds an element with `role="progressbar"`. A PROGRESS of 0.5 sets `aria-valuenow="50"`. After SHUTDOWN the element is gone and the listener is removed.
- [ ] `corepack pnpm gate` exits 0.
## Notes / DO NOT
Mount it through `uiRootFor(this.game)` and use `uiFont`. Respect reduced motion (no animated text). Do not edit `FatalMessage.ts`, `assets.ts` or `BootScene.ts`. Read `node_modules/phaser/skills/scenes/SKILL.md` first.
