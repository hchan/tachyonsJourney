---
id: T-2021
title: Calmer orbit under reduced motion, no jump after a pause, and a lit path that stays bright
kind: task
status: ready
chapter: ch06
parent: T-1933
priority: normal
size: S
model: sonnet
depends: [T-1975]
files: [src/core/timingRing.ts, src/core/timingRing.test.ts, src/game/minigames/timing/TimingRingGame.ts, src/game/minigames/timing/TimingRingGame.test.ts, src/game/minigames/winSparkle.contract.test.ts]
---

## Goal

Three small things in the black hole game, left over from T-1975.

1. **Reduced motion.** Tachyon now swings quickly past the black hole. In the 1280 x 720 picture his top speed is about 1480 px a second, and about 980 with reduced motion on. Before T-1975 it was about 630, and 420 with reduced motion. (Worked out from the oval and lap time, not measured.) Decision: with reduced motion on, slow the whole lap so his top speed is at or under 640 px a second.
2. **Pause.** From reading only: the elapsed time seems to include time spent in the menu (`TimingRingGame.ts` about line 353), so Tachyon would jump on resume. Reproduce it first. If it is real, leave paused time out; if not, say so and change nothing.
3. **Lit path.** The lit stretch shares the backdrop picture (about line 560), so when large words cover the black hole it fades to 40% too, even in high contrast. It shows where a tap counts, so keep it at full strength.

## Acceptance

- [ ] With reduced motion on, a test shows the top speed on the oval is at or under 640 px a second.
- [ ] With reduced motion on, the tap window in milliseconds is at least as long as before, and the lit stretch still matches what is judged.
- [ ] Opening and closing the menu mid-lap leaves Tachyon where he was (test, and one try in headless Chrome).
- [ ] At the largest text the lit stretch is at full strength and the words over it are still easy to read (pictures, normal and high contrast).
- [ ] New tests fail without the change.

## Notes / DO NOT

- No change to the lap or window with reduced motion off.
- The reduced-motion lap is already 1.5 times longer (`CALM_FACTOR` in core/timingRing).
