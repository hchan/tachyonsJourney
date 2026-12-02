---
id: T-0713
title: One calm backdrop motion per ending (three stage)
kind: feature
status: ready
chapter: ch12
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/three/stages/endingBackdrops.ts, src/three/stages/endingBackdrops.test.ts]
---
## Goal
Add `endingBackdrop(id)`, which returns a `BACKDROP_IDS` entry plus a time-based motion for each ending:
- Big Rip: galaxies slowly drift apart.
- Big Crunch: they gather together.
- Big Freeze: stars dim, then rest.
- No End: a nebula slowly brightens.
- Phase Transition: the cosmic web.

Rules:
- Every motion is a function of elapsed time, never a per-frame step.
- Fades stay at or under `MAX_FADE_HZ`, with no red flash.
- With reduced motion, the backdrop is a static pose.
- An unknown id gets the canonical backdrop.
## Acceptance
- [ ] Tests cover: all five ids, motion at time 0 and at time t, a flash-rate bound, and reduced motion returns a constant.
- [ ] three-disposal-reviewer passes. `corepack pnpm gate` exits 0.
