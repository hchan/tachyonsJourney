---
id: T-0068
title: One source for reduced motion (OS preference, saved setting, registry)
kind: bug
status: draft
chapter: all
parent: none
size: M
model: sonnet
depends: []
files: [src/main.ts, src/game/Director.ts, src/core/contracts.ts]
---
## Goal
Scenes read the registry key `reducedMotion`, else the OS `prefers-reduced-motion`. Nothing sets the registry key. Mini-games get `MiniGameInit.reducedMotion` from the saved `Settings`, which defaults to `false`. So a child with OS reduced motion gets calm story scenes but full-motion mini-games. Pick one source (proposal: saved setting, seeded from the OS value on first run) and feed both. Found by T-0038 (docs/ACCESSIBILITY.md, open decision X2). `Director.ts` is a shared file.

## Acceptance
- [ ] A test shows that with OS reduced motion on and no saved choice, `MiniGameInit.reducedMotion` is `true`.
