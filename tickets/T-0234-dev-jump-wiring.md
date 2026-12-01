---
id: T-0234
title: Wire the ?minigame=chNN dev shortcut into main.ts
kind: task
status: ready
chapter: none
size: S
model: sonnet
depends: [T-0088, T-0233, T-0276]
files: [src/main.ts]
---

## Goal
Use parseMiniGameJump from src/game/devJump.ts. Only in dev builds (import.meta.env.DEV): when ?minigame=chNN parses, start that chapter's mini-game scene through the Director's public start path, never by starting chapter scenes directly. Production builds ignore the parameter.

## Acceptance
- [ ] In dev, ?minigame=ch05 opens the ch05 mini-game.
- [ ] A production build ignores it (test or build-string check).
- [ ] Gate green.
