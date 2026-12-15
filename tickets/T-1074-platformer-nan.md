---
id: T-1074
title: Platformer: non-finite frame time must not corrupt player state
kind: task
chapter: none
parent: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [src/core/platformer.ts, src/core/platformer.test.ts]
---
## Goal
A NaN rawDt stays NaN through Math.min(Math.max(rawDt,0),MAX_DT) and every position and speed becomes NaN. Treat a non-finite frame time as 0 (fails-first test). Also add tests: a jump fails once coyote time (0.15 s) has run out; an early jump press is forgotten after 0.15 s; jumping up through a platform does not land on it; an empty platform list does not throw. Edit only the listed files.
