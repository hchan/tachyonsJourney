---
id: T-0475
title: Unit tests for audio mix maths
kind: task
status: ready
priority: normal
chapter: none
parent: none
size: S
model: sonnet
depends: []
files: [src/core/audio/mix.test.ts]
---
## Goal

Cover the edges of `envelopeAt`, `clampMaster` with NaN and the cap, and the half-open window of `transientsInWindow`.

## Acceptance

- [ ] Tests fail first (shown by a deliberate code change, then reverted), then pass.
- [ ] `corepack pnpm gate` exits 0.
