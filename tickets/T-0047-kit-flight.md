---
id: T-0047
title: Kit: FlightField dodge (ch1, ch11, ch12 recap)
kind: feature
status: done
chapter: ch01
parent: T-0046
size: M
model: sonnet
depends: [T-0025, T-0080, T-0081]
files: [src/game/minigames/flight/**, src/core/flight.ts]
---
## Goal
Pointer or keyboard steering, scrolling hazards, range ring (ch1: keep Girl Tachyon in range), receding star (ch11).

## Acceptance
- [ ] Logic tests; human check on a phone.

Done by T-0047 (3c0a885, merge 4df270d); ch01 and ch11 use it in src/game/scenes/minigameMap.ts.
