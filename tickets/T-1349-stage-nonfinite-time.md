---
id: T-1349
title: Stage update ignores non-finite time instead of freezing spin
kind: bug
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [src/three/stages/PlanetStage.ts, src/three/stages/ChapterStage.ts, src/three/stages/allStages.contract.test.ts]
---
## Goal
In both update() methods Math.max(0, timeMs - this.lastMs) returns NaN for NaN input, so this.angle is NaN on every later frame and spin freezes for the chapter. Skip non-finite time and keep lastMs. Also give PlanetStage.update the isDisposed guard ChapterStage has. Test first: the contract test feeds NaN then Infinity then 1000 and 2000; every stage rotation stays finite and still changes; it fails before the fix. Run three-disposal-reviewer after landing (main session).
