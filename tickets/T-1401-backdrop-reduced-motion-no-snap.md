---
id: T-1401
title: Backdrop does not snap when reduced motion toggles at runtime
kind: code
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/three/stages/backdrops.ts, src/three/stages/backdrops.test.ts]
---
## Goal
Review of T-1394: backdrops.ts ~447-451 sets ring and web rotation to 0 and fade to 1 at once under reduced motion, so a runtime toggle snaps the backdrop (a cut). Accumulate the backdrop's own angle with the reduced-motion factor as ChapterStage does, and ease the fade. Acceptance, failing first: toggling reduced motion mid-run changes ring rotation by at most one frame step. Create backdrops.test.ts if absent. Run three-disposal-reviewer after.
