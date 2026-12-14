---
id: T-0315
title: MINIGAME-PLAN wiring, kind-safety and build order match the code
kind: docs
status: done
chapter: none
parent: T-0303
size: S
model: sonnet
depends: []
files: [docs/story/MINIGAME-PLAN.md, tickets/done/T-0315-minigame-plan-matches-code.md]
---
## Goal
docs-reviewer found MINIGAME-PLAN.md still describes plans that were dropped or built: the T-0080 catalogue (no `catalogue.ts`, no `entry.ts`), scene keys that do not exist, the `flight` folder (it is `dodge`), T-0081 as planned, a stale build order, and a non-key in the scene key column.

## Acceptance
- [ ] The Wiring section describes `minigameMap.ts` and `lazyScenes.ts` and the real folders and keys.
- [ ] Kind-safety is marked built (`attemptPanel.ts`, T-0081).
- [ ] The build order is marked done or removed, and ch09 states honestly what is built.
- [ ] The bonus row's scene key cell is `-`.
- [ ] `corepack pnpm gate` passes; docs-reviewer clean.

## Notes / DO NOT
Docs only. Do not edit other tickets.
