---
id: T-1276
title: Tests for spawnGapMs and keyTarget
kind: code
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/core/dodge.test.ts]
---
## Goal
spawnGapMs is 950 at rng=0 and below 1550 just under 1; with slow motion the gap is always longer (1500 to 2100). keyTarget points in the pressed direction and returns pos unchanged for (0, 0). Prove red under a local mutation; never commit it.
