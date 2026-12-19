---
id: T-1533
title: Ch06 timing game says it needs three good taps and shows 0 of 3 from the start
kind: code
chapter: ch06-circle-of-life
status: ready
priority: normal
size: S
model: sonnet
parent: none
depends: []
files: [src/story/chapters/ch06-circle-of-life.ts, src/game/minigames/timing/TimingRingGame.ts, src/game/minigames/timing/TimingRingGame.test.ts]
---
## Goal
`TAPS_TO_ESCAPE = 3` (src/core/timingRing.ts:9) but the ch06 howToPlay and hint (~l.139-140) read as one tap, and the "N of 3" count only appears after the first good tap (TimingRingGame.ts ~l.130). Keep 3 taps. Show the count from the start ("0 of 3"). In ch06 howToPlay, change only the tap instruction to say three good taps, e.g. "... press Space three times, each time it lines up" (keep the rest of the approved wording; hint word cap 30). First check whether `difficulty` changes the tap count; if it does, word it as "a few good taps" and show the real number.
## Acceptance
- Fails first: a test that the progress line reads "0 of 3" right after build(), and a data test that ch06 howToPlay mentions three (or the real count).
- The gate is green. Fails-first proof only in a copy under ~/.scratch, never in place.
