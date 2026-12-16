---
id: T-1400
title: Stage clock: one MAX_STEP_MS, one step, tests for orbs, slots, fade
kind: code
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/three/stages/ChapterStage.ts, src/three/stages/PlanetStage.ts, src/three/stages/ThreeStage.ts, src/three/stages/allStages.contract.test.ts]
---
## Goal
Review of T-1394: MAX_STEP_MS is defined in ChapterStage.ts:28 and PlanetStage.ts:90; export one constant (ThreeStage.ts). In ChapterStage.ts ~143-146 compute const step = Math.min(dt, MAX_STEP_MS) once and keep lines under 100 columns. Add a ChapterStage test where a long gap advances ArtSlot opacity, orb uOpen and position.y by at most one 100 ms step, with a pause length that is not a whole number of periods. Run three-disposal-reviewer after.
