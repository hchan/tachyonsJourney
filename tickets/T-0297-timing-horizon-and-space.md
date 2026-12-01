---
id: T-0297
title: Timing ring never says you escape a horizon, and Space ignores the open panel
kind: bug
status: ready
chapter: ch06
parent: none
size: S
model: sonnet
depends: []
files: [src/game/minigames/timing/TimingRingGame.ts, src/game/minigames/timing/TimingRingGame.test.ts, src/core/timingRing.ts, src/core/timingRing.test.ts, src/story/chapters/ch06-circle-of-life.ts]
---
## Goal
Science, tone and disposal reviews (2026-11-30). Nothing escapes from inside an event horizon: mission "Help Tachyon swing away before he reaches the black hole's horizon", win "You swung free, just before the horizon!". Replace "furthest point of the oval" with "Wait till Tachyon is as far out as he goes." Remove the duplicate "choose Retry" line. Bug: Space on the focused Retry button, or a click on the full-screen zone, counts another miss while the panel is open; add a `waitingOnPanel` flag set after `missed()` and cleared on retry.

## Acceptance
- [ ] Test: Space and zone taps while the panel is open add no miss.
- [ ] science-fact-checker and dialogue-tone-editor clean.
- [ ] `corepack pnpm gate` exits 0.
