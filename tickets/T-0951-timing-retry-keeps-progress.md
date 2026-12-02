---
id: T-0951
title: Timing ring Retry keeps on-time taps, and a held Space counts once
kind: bug
chapter: none
parent: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [src/game/minigames/timing/TimingRingGame.ts, src/game/minigames/timing/TimingRingGame.test.ts]
---
## Goal
The core rule (src/core/timingRing.ts ~62) keeps progress and widens the window after a miss, but the scene's resetAttempt (TimingRingGame.ts ~120-126) calls newTiming() and throws both away. Retry keeps this.state. The Space handler (~66) ignores e.repeat (pattern: StringGame.ts ~244). If a progress line is added, draft for owner: "You still have {n} of 3. Try again!" Main session runs three-disposal-reviewer.
## Acceptance
- [ ] Tests (fail first): win once, miss, Retry, next on-time tap counts toward 3 with the widened window kept; two keydown-SPACE events with {repeat:true} change nothing.
- [ ] `corepack pnpm gate` exits 0.
