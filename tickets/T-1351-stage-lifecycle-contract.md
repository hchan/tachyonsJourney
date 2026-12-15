---
id: T-1351
title: Stage lifecycle and reduced-motion contract checks
kind: test
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: [T-1349]
files: [src/three/stages/allStages.contract.test.ts]
---
## Goal
For every stage in the factory list also check: double dispose is safe, update() after dispose is safe, and reduced motion moves it less than normal motion over the same 10 s. Owner decision (you decide): slowing to 0.25 speed is fine under reduced motion, no need for full stillness. A stub stage that ignores reduced motion must fail.
