---
id: T-0068
title: One source for reduced motion (OS preference, saved setting, registry)
kind: bug
status: ready
chapter: all
parent: none
size: M
model: sonnet
depends: []
files: [src/game/minigames/MiniGameScene.ts, src/game/minigames/MiniGameScene.test.ts, docs/ACCESSIBILITY.md]
---
## Goal
Scenes read the registry key `reducedMotion`, else the OS `prefers-reduced-motion`. Nothing sets the registry key. Mini-games get `MiniGameInit.reducedMotion` from the saved `Settings`, which defaults to `false`. So a child with OS reduced motion gets calm story scenes but full-motion mini-games. Pick one source (proposal: saved setting, seeded from the OS value on first run) and feed both. Found by T-0038 (docs/ACCESSIBILITY.md, open decision X2). `Director.ts` is a shared file.

## Acceptance
- [ ] A test shows that with OS reduced motion on and no saved choice, `MiniGameInit.reducedMotion` is `true`.

## Plan notes (2026-11-30, supersedes conflicting text above)
contracts.ts:47 miniGameInit copies only saved settings.reducedMotion; shell.ts:58 already puts the resolved value in the registry. In MiniGameScene.init use data.init.reducedMotion || registry.get('reducedMotion') === true (literal key; a test asserts it equals REGISTRY_REDUCED_MOTION, avoiding a minigames->shell import). Fix the stale 'Known gaps' text. Acceptance: registry true + saved false gives reducedMotion true (fails today).
