---
id: T-1605
title: TimingRing orbit slows under reduced motion
kind: code
chapter: none
status: ready
priority: normal
size: S
model: sonnet
parent: none
depends: [T-1604]
files: [src/game/minigames/timing/TimingRingGame.ts, src/game/minigames/timing/TimingRingGame.test.ts, src/core/timingRing.ts, src/core/timing-orbit-rng.test.ts, src/game/minigames/frameMotion.contract.test.ts, src/game/minigames/winSparkle.contract.test.ts]
---
## Goal
The TimingRing orbit runs at full speed when reduced motion is on (`readReducedMotion`), and frameMotion.contract.test.ts exempts it (about line 133). Under reduced motion, make the orbit period 1.5 times longer and widen the hit window to match, so the game stays as easy in time. Keep the motion time-based (no per-frame increments). Put the period and window maths in `src/core/timingRing.ts` as a pure function with a test. Remove the TimingRing exemption, or turn it into a real reduced-motion check, in frameMotion.contract.test.ts.
## Acceptance
- Fails first: a TimingRingGame test shows the orbit angle after a fixed time is smaller under reduced motion than without; it fails today.
- The core test covers the new function for both settings.
- Gate green. code-reviewer and three-disposal-reviewer run before landing.
