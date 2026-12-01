---
id: T-0250
title: Platformer physics (pure)
kind: feature
status: ready
chapter: none
size: M
model: sonnet
depends: []
files: [src/core/platformer.ts, src/core/platformer.test.ts]
---

## Goal
Time-based jump and gravity, dt capped at 50 ms, coyote time, jump buffer, moving-window platforms; a fall respawns at the last ledge and never ends the run. Pure TS, no phaser.

## Acceptance
- [ ] Same jump gives the same height at 30 and 120 fps.
- [ ] A jump pressed inside the buffer fires on landing.
- [ ] A fall returns respawn, never a lost state. Gate green.
