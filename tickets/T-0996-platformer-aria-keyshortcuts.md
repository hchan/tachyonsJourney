---
id: T-0996
title: Platformer: the on-screen buttons name their keys (aria-keyshortcuts)
kind: task
chapter: none
parent: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/platformer/PlatformerGame.ts, src/game/minigames/platformer/PlatformerGame.test.ts]
---
## Goal
Give each Platformer on-screen button the key(s) the scene actually binds as `aria-keyshortcuts` (jump: Space/ArrowUp/W if those are bound; read the handler).
## Acceptance
- [ ] Test (fails first): each control has the right `aria-keyshortcuts`, and it survives a scene restart.
- [ ] `corepack pnpm gate` exits 0.
