---
id: T-0811
title: qa play reports memory not returning after ch01, ch03 and ch04
kind: bug
status: ready
chapter: none
parent: none
priority: high
size: S
model: sonnet
depends: [T-0809]
files: [tools/qa/suites/playthrough.ts, tools/qa/suites/playthrough.test.ts, tools/qa/helpers.ts]
---
## Goal
A local `qa play --local` (~/.scratch/qa-runs/t0809-2) logs `memory did not return after leaving` ch01 (geometries 4 -> 5), ch03 (4 -> 6, textures 3 -> 5) and ch04 (6 -> 8). Find whether the bot measures too early (a lazy stage still loading) or a ThreeStage really leaks; if the game leaks, report it as a src/ ticket.
## Acceptance
- [ ] Cause recorded; a test or a fix as the cause allows.
## Notes / DO NOT
Run three-disposal-reviewer if src/three is touched. No remote runs.
