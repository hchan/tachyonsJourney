---
id: T-1394
title: Stages resume without a jump after a pause
kind: code
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/three/ThreeHost.test.ts, src/three/stages/ChapterStage.ts, src/three/stages/PlanetStage.ts, src/three/stages/allStages.contract.test.ts]
---
## Goal
ThreeHost skips stage.update while hidden, covered or context-lost (ThreeHost.ts ~371); ChapterStage.ts ~136 and PlanetStage.ts ~145 then use timeMs - lastMs with no upper clamp, so spin and orbs/art slots/backdrop fade jump on resume (a cut, against the fade-not-cut rule). Give each stage its own clock advancing at most 100 ms per frame and drive rotation, orbs, slots and fade from it. Acceptance, failing first: updates at 1000, 2000, 62000, 63000 ms; rotation change from 2000 to 62000 is at most one 100 ms step, for every stage. Adjust the ChapterStage.test.ts 'without a jump' test only if its timings need it. Run three-disposal-reviewer after.
