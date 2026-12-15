---
id: T-1062
title: Timeline stops for good after one NaN advance
kind: bug
chapter: none
parent: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [src/core/timeline.ts, src/core/timeline.test.ts]
---
## Goal
advance(NaN) sets prev = Math.max(prev, NaN) = NaN, so no beat ever fires again (BigBangScene is the only caller). Fix: a NaN elapsedMs returns [] and leaves prev unchanged; -Infinity must not move prev backwards. Fails first: advance(NaN) then advance(200) must return both beats at 0 and 100 ms.
