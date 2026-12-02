---
id: T-0994
title: Ratio: the mixer buttons name their keys (aria-keyshortcuts)
kind: task
chapter: none
parent: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/ratio/RatioMixerGame.ts, src/game/minigames/ratio/RatioMixerGame.test.ts]
---
## Goal
Nothing in src sets `aria-keyshortcuts`. Give each Ratio mixer DOM button the key(s) the scene actually binds (read the key handler; do not invent keys).
## Acceptance
- [ ] Test (fails first): each control has the right `aria-keyshortcuts`, and it survives a scene restart.
- [ ] `corepack pnpm gate` exits 0.
