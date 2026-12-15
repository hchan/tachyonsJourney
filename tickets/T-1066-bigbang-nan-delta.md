---
id: T-1066
title: BigBangScene running total turns NaN after one bad delta
kind: bug
chapter: 1
parent: none
status: ready
priority: normal
size: S
model: sonnet
depends: [T-1062]
files: [src/game/scenes/setpieces/BigBangScene.ts, src/game/scenes/setpieces/bigBangDelta.test.ts]
---
## Goal
BigBangScene does `this.elapsedMs += delta` (about line 126). One NaN delta makes the total NaN for good, so no beat fires and the flash and scream maths (about lines 133, 136, 161) go NaN. T-1062 fixed the core timeline only. Skip a delta that is not finite before adding it; keep the flash-rate and reduced-motion rules unchanged. Put the guard in a tiny pure helper if the scene cannot be tested directly, and test it. Fails first: a NaN delta then a normal delta still advances the total.
