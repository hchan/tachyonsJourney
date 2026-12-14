---
id: T-0998
title: Gentle timing window never below 300 ms (open decision X5)
kind: feature
chapter: none
parent: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/core/timingRing.ts, src/core/timingRing.test.ts]
---
## Goal
Owner approved 2026-12-14 (decision X5): in gentle mode the timing window never shrinks below 300 ms; normal stays at 120 ms.
## Acceptance
- [ ] Test (fails first) for the gentle floor; normal unchanged.
- [ ] `corepack pnpm gate` exits 0.
