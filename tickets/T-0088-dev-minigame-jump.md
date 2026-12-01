---
id: T-0088
title: Dev shortcut ?minigame=chNN to open any chapter's mini-game
kind: task
status: draft
chapter: all
parent: T-0046
size: S
model: sonnet
depends: [T-0080]
files: [src/main.ts, src/game/devJump.ts, src/game/devJump.test.ts]
---
## Goal
Human checks for each kit (phone, keyboard, colour-blind) need a fast way in. `?minigame=ch05` starts the scene from `MINIGAME_SCENE_MAP` (or the placeholder) with a real `miniGameInit` for that chapter, after Preload. It generalises the existing `?scene=fusion` shortcut, which stays working. `devJump.ts` holds the pure parse (`'ch05'` -> chapter id or `null` for anything unknown).

## Acceptance
- [ ] `devJump.test.ts`: valid, unknown and malformed values; fails before the change.
- [ ] `corepack pnpm gate` passes; in `dev`, `?minigame=ch02` opens the fusion game and `?minigame=ch10` the placeholder.

## Notes / DO NOT
- Dev only: guard with `import.meta.env.DEV` so the production build ignores the parameter.
- Must run after T-0080 (both edit `main.ts`).
