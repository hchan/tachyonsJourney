---
id: T-0517
title: SpinPair hands its tip to the shared panel
kind: task
status: ready
chapter: none
parent: T-0466
priority: normal
size: S
model: sonnet
depends: [T-0510]
files: [src/game/minigames/spinpair/SpinPairGame.ts, src/game/minigames/spinpair/SpinPairGame.test.ts]
---
## Goal
Once T-0510 lands, the ch01 spin tip would show twice. Make it show only once, choosing the approach the owner picks (question 1).
## Acceptance
- [ ] A test shows the tip text appears once per attempt. Reduced motion and teardown tests stay green.
