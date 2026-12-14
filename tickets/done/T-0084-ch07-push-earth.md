---
id: T-0084
title: ch07 on the ZoneBand kit (nudge Earth with momentum)
kind: feature
status: dropped
chapter: ch07
parent: T-0046
size: S
model: sonnet
depends: []
files: [src/core/zone.ts, src/core/zone.test.ts, src/game/minigames/zone/ZoneGame.ts, src/game/minigames/zone/entry.ts]
---
## Goal
T-0049 ships the kit with the ch05 config (hold a planet in the band). This ticket adds the ch07 "push" mode to the same scene: Tachyon makes short nudges (tap or drag length = speed), each nudge changes Earth's orbit radius by momentum (mass x speed, pure maths in `src/core/zone.ts`), and Earth must rest in the band for 2 seconds. Too hard a nudge overshoots; it is a miss, never a crash or a burnt Earth. Add `'ch07.game'` to `zone/entry.ts`.

## Acceptance
- [ ] `zone.test.ts`: momentum shift is proportional to speed; a known nudge sequence lands in the band; overshoot is reported as a miss. Fails before the change.
- [ ] Misses go through `missed()` (T-0081); skip after 2. `corepack pnpm gate` passes.

## Notes / DO NOT
- The science fact for ch07 already exists in data; do not add text here.
- If the kit ticket names its files differently, use its names and say so in the report.

## Plan notes (2026-11-30, supersedes conflicting text above)
Superseded: minigameMap.ts + lazyScenes.ts (T-0141) do the routing; ch07 ZoneBand and ch11 Dodge are built.
