---
id: T-new
title: Slow Tachyon's swing past the black hole under reduced motion
kind: task
status: draft
chapter: ch06
parent: T-1933
priority: low
size: S
model: sonnet
depends: [T-1975]
files: [src/core/timingRing.ts, src/core/timingRing.test.ts, src/game/minigames/timing/TimingRingGame.ts, src/game/minigames/timing/TimingRingGame.test.ts]
---

## Goal

Since T-1975 Tachyon moves by Kepler's law, so he swings quickly past the black hole. In the 1280 x 720 picture his top speed is about 1480 px a second, and about 980 with reduced motion on. With the old steady angle it was about 630, and 420 with reduced motion. (All worked out from the oval and lap time, not measured.)

Decide whether reduced motion should be calmer than this, for example by slowing the whole lap more, and if so build it. The timing window round the far point must stay as generous in milliseconds, and the lit stretch of path must still match what is judged.

## Acceptance

- [ ] With reduced motion on, Tachyon's top speed on screen is at or under the figure the decision names.
- [ ] A test that fails without the change.

## Notes / DO NOT

- The reduced-motion lap is already 1.5 times longer (`CALM_FACTOR` in core/timingRing).
