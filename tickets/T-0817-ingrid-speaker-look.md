---
id: T-0817
title: Ingrid the Infrared speaker name and cast look
kind: feature
status: ready
chapter: ch10
parent: T-0812
priority: normal
size: M
model: sonnet
depends: [T-0816, T-0832]
files: [src/game/ui/speakers.ts, src/game/ui/speakers.test.ts, src/three/cast/castLooks.ts, src/three/cast/castLooks.test.ts, src/story/chapterArt.test.ts, src/story/chapters/ch10-the-runaway-galaxies.ts]
---
## Goal
Add speaker name `ingrid` -> `Ingrid`; add cast look `ingrid` (warm ember body, slow phaseMs of 2500 or more, no flashing); add `ingrid` to CAST in chapterArt.test.ts; set ch10 `art.cast` to `['tachyon', 'ingrid']`.
## Acceptance
- [ ] A speakers.test case for ingrid and a castLooks.test case fail first. `corepack pnpm gate` exits 0. (Main session runs three-disposal-reviewer.)
## Notes / DO NOT
No saturated red flashes. The look is data only.
