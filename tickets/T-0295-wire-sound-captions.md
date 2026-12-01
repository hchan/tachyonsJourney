---
id: T-0295
title: Wire sound captions and cue router in main.ts
kind: feature
status: draft
chapter: none
parent: T-0153
size: S
model: sonnet
depends: [T-0153]
files: [src/main.ts]
---
## Goal
main.ts calls connectSynth without `doc` (so the cue router is idle) and without `captions`. Pass `doc: document` and `captions: { doc: document, parent: uiRootFor(game).el }`. Check the reducedMotion registry flag is set by the shell.

## Acceptance
- [ ] `corepack pnpm gate` green.
