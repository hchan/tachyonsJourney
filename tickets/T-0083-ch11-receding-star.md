---
id: T-0083
title: ch11 on the FlightField kit (reach the furthest star)
kind: feature
status: dropped
chapter: ch11
parent: T-0046
size: S
model: sonnet
depends: []
files: [src/core/flight.ts, src/core/flight.test.ts, src/game/minigames/flight/FlightGame.ts, src/game/minigames/flight/entry.ts]
---
## Goal
T-0047 ships the kit with the ch01 config (keep the Girl Tachyon in range). This ticket adds the ch11 config to the same scene: the goal is a star that recedes slowly (dark energy) and is reached after a set flight time; asteroids as in ch01. The variant is picked from `init.chapterId` through a pure config table in `src/core/flight.ts`, not by a second scene. Add `'ch11.game'` to `miniGameIds` in `flight/entry.ts`.

## Acceptance
- [ ] `flight.test.ts`: the ch11 config reaches the star in a bounded time with steady steering, and a hit costs time, never the run. Fails before the change.
- [ ] A hit is a miss through `missed()` (T-0081): hint and retry, skip after 2. No game over.
- [ ] Reduced motion: slower scroll, no screen shake. `corepack pnpm gate` passes.

## Notes / DO NOT
- Mission and hint text come from `ch11` data; no story text in scene code.
- If the kit ticket names its files differently, use its names and say so in the report.

## Plan notes (2026-11-30, supersedes conflicting text above)
Superseded: minigameMap.ts + lazyScenes.ts (T-0141) do the routing; ch07 ZoneBand and ch11 Dodge are built.
