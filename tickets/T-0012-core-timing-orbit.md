---
id: T-0012
title: Core pure maths: timeline, orbit ellipse, seeded rng
kind: feature
status: ready
chapter: all
parent: none
size: S
model: sonnet
depends: [T-0006]
files: [src/core/timeline.ts, src/core/orbit.ts, src/core/rng.ts, src/core/*.test.ts]
---
## Goal
timeline(beats, elapsedMs) returns newly fired beats; orbit gives a point on a tilted ellipse (rx 80, ry 40 at 1024 wide, period 1 s, random tilt); rng is mulberry32. No Phaser.

## Acceptance
- [ ] `pnpm test src/core` passes; orbit at t=0 equals t=1000 ms.
