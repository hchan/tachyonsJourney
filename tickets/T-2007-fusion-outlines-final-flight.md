---
id: T-2007
title: Fusion high contrast outlines stay on during the last flight
kind: bug
status: ready
chapter: all
parent: T-1970
priority: low
size: S
model: sonnet
depends: [T-1998]
files: [src/game/minigames/fusion/FusionGame.ts, src/game/minigames/fusion/FusionGame.test.ts]
---

## Goal

In high contrast, keep Harry's square and Helen's round outline until the atoms of the last round meet. `drawOutlines` returns early when `state.status` is `won`, and the status turns `won` at the second launch, while both atoms are still flying.

## Acceptance

- [ ] A test: in high contrast, launch both atoms in round 2 and call `update()` before the reveal; both outlines are drawn. After the reveal none are.

## Notes / DO NOT

- Seen while building T-1998: high contrast switched on during the last flight shows no outlines. A game started in high contrast uses the same early return (read in the code, not captured).
- DO NOT change the rules in `src/core/fusion.ts`.
