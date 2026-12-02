---
id: T-0810
title: Play bot gets stuck on the ch07 zone-push mini-game
kind: bug
status: ready
chapter: ch07
parent: none
priority: normal
size: S
model: sonnet
depends: [T-0809, T-0811]
files: [tools/qa/suites/playthrough.ts, tools/qa/suites/playthrough.test.ts]
---
## Goal
After T-0809, `qa play --local` (report ~/.scratch/qa-runs/t0809-2) passes ch01 to ch06 and stops in ch07: `stuck on mg-zone-push in ch07-a-planet-called-earth for 120s`. Find why the driver's Shoot loop does not finish the game (retry panel scope as in T-0809, or a bot that never skips) and fix it.
## Acceptance
- [ ] A unit test that fails first.
- [ ] A local `qa play --local` run passes ch07.
## Notes / DO NOT
Do not edit src/. No remote runs.
