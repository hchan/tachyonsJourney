---
id: T-0930
title: Continue button names the chapter you will resume
kind: feature
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/scenes/TitleScene.ts, src/game/scenes/TitleScene.test.ts]
---
## Goal
Check first whether the title's preview or status element already names the saved chapter; if it does, report and stop. Otherwise a returning player sees "Continue: Chapter 5, The Goldilocks Zone" (also the accessible name), not just "Continue". An unknown chapter keeps the bare label (T-0903 behaviour). New string draft for owner.
## Acceptance
- [ ] Fails first: with a save at ch05 the continue button's text contains the ch05 title; with an unknown id it is "Continue".
- [ ] `corepack pnpm gate` exits 0.
