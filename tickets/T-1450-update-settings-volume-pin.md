---
id: T-1450
title: Pin updateSettings behaviour for out-of-range volume
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/core/settings.test.ts]
---
## Goal
`updateSettings` (settings.ts ~22-23) keeps the previous value when a patch is rejected (e.g. volume 1.5), while `sanitiseSettings` (save.ts ~60-63) clamps on load. Neither is tested for `updateSettings`. Pin the current behaviour (keep previous) for volume 1.5, -0.2 and NaN. Test only; if the current behaviour differs from this description, pin what it really does and report it. No src edits.
Fails first: not applicable (pins existing behaviour); mutate the guard locally to see the test fail, then restore.
