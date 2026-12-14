---
id: T-1027
title: Timing test helper stops reading private freeTryUsed
kind: test
chapter: none
parent: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/minigames/timing/TimingRingGame.test.ts]
---
## Goal
forceMiss() reads freeTryUsed through a cast. Same fix as T-1026. grep freeTryUsed must find nothing in the file.

Test-only: change no game code. Verify first that the gap still exists on master; if it does not, make no commit and report that.
