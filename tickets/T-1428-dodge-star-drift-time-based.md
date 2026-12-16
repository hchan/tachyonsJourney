---
id: T-1428
title: Dodge background star drift uses time, not per-frame steps
kind: code
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/dodge/DodgeGame.ts, src/game/minigames/dodge/DodgeGame.test.ts]
---
## Goal
`draw()` moves each star by a fixed amount per frame (`s.x -= s.s * drift`), the legacy per-frame-increment bug: stars move twice as fast at 120 Hz. Pass the frame time `dt` (ms) into `draw()` and use a drift speed per millisecond. Keep today's speed at 60 Hz (the per-frame value times 60 per second) and keep reduced-motion drift strictly slower, as `frameMotion.contract.test.ts` expects; run that test too.
Fails first (DodgeGame.test.ts): same seed, `update` 60 times at 16 ms versus 30 times at 33 ms: star positions within 1 px (fails today).
