---
id: T-1437
title: harmonicFreqs caps how many harmonics it returns
kind: code
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/core/audio/harmonics.ts, src/core/audio/harmonics.test.ts]
---
## Goal
The 2000 Hz ceiling is the only limit on the loop: `harmonicFreqs(1e-3, Infinity)` returns about 2,000,000 entries and a smaller base effectively hangs. Add `MAX_HARMONICS = 32` (check the string-note recipes in the repo use no more than that; if they use more, set it to the largest recipe count and say so) and test NaN, negative and Infinity for `base` and `count`.
Fails first: `harmonicFreqs(1e-3, Infinity).length <= 32`.
