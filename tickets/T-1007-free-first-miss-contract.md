---
id: T-1007
title: Contract test: free first miss in Platformer, Timing, Fusion, Kitchen, Ratio, Redshift
kind: task
chapter: none
parent: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/freeFirstMiss.contract.test.ts]
---
## Goal
Add a contract test in the style of heldKey.contract.test.ts (reuse its harness): for each game with a free first miss, the first miss does not call `missed()`, the second does, and after a retry AND after a shutdown-then-create restart the first miss is free again (the restart check is a gap the reviewers flagged for Kitchen, Ratio and Redshift). Keep an explicit list of games without a free miss, with a reason (e.g. Fossils awaits owner text, T-1003); a new game must be in one list.
## Acceptance
- [ ] Test passes today and fails if a game's flag reset is removed (check once by hand).
- [ ] No source file changes. `corepack pnpm gate` exits 0.
