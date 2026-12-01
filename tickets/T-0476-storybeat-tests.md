---
id: T-0476
title: Unit tests for storyBeat helpers
kind: task
status: ready
priority: normal
chapter: none
parent: none
size: S
model: sonnet
depends: []
files: [src/game/scenes/storyBeat.test.ts]
---
## Goal

Cover a non-story step, a missing beat id, and that `starField` gives the same result for the same seed, keeps values in range, and treats a negative count as 0.

## Acceptance

- [ ] Tests fail first (shown by a deliberate code change, then reverted), then pass.
- [ ] `corepack pnpm gate` exits 0.
