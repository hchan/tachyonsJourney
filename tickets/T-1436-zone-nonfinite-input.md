---
id: T-1436
title: Zone core ignores non-finite steer, dt and drag so the game cannot hang
kind: code
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [src/core/zone.ts, src/core/zone.test.ts]
---
## Goal
`clamp01` in zone.ts lets NaN through. A NaN `steer` or `dtMs` makes `stepHold` set the position to NaN; `shoot(state, NaN)` then `stepPush` gives a NaN velocity that never settles, so the attempt never reaches won or failed. Guard `steer`, `dtMs` and `drag`: NaN counts as 0 (no steer), and a non-finite `dtMs` is ignored. `ZoneBandGame.ts` is a caller and does not change.
Fails first (zone.test.ts): `stepHold(newZone(zoneConfig('hold')), 16, NaN).position` is finite; after `shoot(push, NaN)` and ten `stepPush(s, 16)` the velocity is finite.
