---
id: T-1289
title: WinMoment follows a reduced-motion change between wins
kind: test
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/ui/WinMoment.test.ts]
---
## Goal
reducedMotion() is read on every show(). Test a full-motion win, then switch reduced motion on and win again: transition and transform empty, opacity 1, text cleared after one hold, no timers after destroy.
