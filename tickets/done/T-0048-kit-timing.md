---
id: T-0048
title: Kit: TimingRing (ch6 black-hole escape, shares fusion timing)
kind: feature
status: done
chapter: ch06
parent: T-0046
size: M
model: sonnet
depends: [T-0014, T-0025, T-0080, T-0081]
files: [src/game/minigames/timing/**, src/core/timing.ts]
---
## Goal
Tap at the far point of the orbit inside a shrinking window; three on-time taps escape.

## Acceptance
- [ ] Judge-logic tests.

Done by T-0048 (719cd8e, merge 27e21ee); ch06 uses it in src/game/scenes/minigameMap.ts.
