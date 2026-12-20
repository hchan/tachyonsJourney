---
id: T-1655
title: Find what state Director.memory.test.ts mutation cases leave behind
kind: task
status: draft
chapter: none
parent: none
priority: low
size: S
model: sonnet
depends: [T-1652]
files: [src/game/Director.memory.test.ts]
---
## Goal
In T-1652 a replay case run after the mutation cases ("never disposed", "stop never emits shutdown", "teardown does nothing") reported memory above baseline, though it passes alone or before them. Something outlives those tests (a module-level cache or a pending async mount). Find it, make each test isolated, then drop the ordering comments in the file.

## Acceptance
- The side-entry describe passes when moved after the mutation tests. Run vitest src/game, typecheck, lint.
