---
id: T-0941
title: ch05 zone hold has a second, shorter hold after the first
kind: feature
status: ready
chapter: ch05
parent: none
priority: low
size: M
model: sonnet
depends: [T-0920]
files: [src/core/zone.ts, src/core/zone.test.ts, src/game/minigames/zone/ZoneBandGame.ts, src/game/minigames/zone/ZoneBandGame.test.ts]
---
## Goal
Hold mode is one hold. Add a second hold in which the planet drifts faster, with gentle as the floor. Push mode (ch07) does not change.
## Acceptance
- [ ] Fails first: after the first hold the status is `playing` with `round: 2`; win comes after the second hold. The ch07 push tests do not change.
- [ ] `corepack pnpm gate` exits 0. Main session runs three-disposal-reviewer.
