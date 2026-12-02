---
id: T-0862
title: Wire the Pause menu feedback option in the shell
kind: feature
status: ready
chapter: none
parent: T-0045
priority: normal
size: S
model: sonnet
depends: [T-0829]
files: [src/game/shell.ts]
---
## Goal
Pass the `feedback` option (safeStorage store, chapter ids in list order, current chapter and step) to `mountPauseMenu` in `src/game/shell.ts` so the Feedback button appears in the Pause menu.
## Acceptance
- [ ] The Pause menu shows Feedback in the running game; ratings reach the local store.
- [ ] `corepack pnpm gate` exits 0.
## Notes / DO NOT
No network. Button labels in FeedbackPanel.ts are draft copy for the owner.
