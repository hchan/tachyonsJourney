---
id: T-0813
title: Add the redshift-sort mini-game family
kind: task
status: ready
chapter: ch10
parent: T-0812
priority: high
size: S
model: sonnet
depends: []
files: [src/story/types.ts, src/game/minigames/redshift/RedshiftGame.test.ts]
---
## Goal
RedshiftGame.test.ts borrows `family: 'layer-sort'` (the fossils game). Add `'redshift-sort'` to `MiniGameFamily` and use it in the test fixture. Delete the "Placeholder family" comment.
## Acceptance
- [ ] With the fixture changed first, `corepack pnpm typecheck` fails; after the types.ts change it passes.
- [ ] `corepack pnpm gate` exits 0.
## Notes / DO NOT
types.ts is a shared file: change only the union; do not touch SAVE_VERSION.
