---
id: T-0995
title: Zone: the steer and shoot buttons name their keys (aria-keyshortcuts)
kind: task
chapter: none
parent: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/zone/ZoneBandGame.ts, src/game/minigames/zone/ZoneBandGame.test.ts]
---
## Goal
Give each Zone band on-screen button the key(s) the scene actually binds as `aria-keyshortcuts` (read the key handler; do not invent keys).
## Acceptance
- [ ] Test (fails first): each control has the right `aria-keyshortcuts`, and it survives a scene restart.
- [ ] `corepack pnpm gate` exits 0.
