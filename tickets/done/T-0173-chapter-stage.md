---
id: T-0173
title: ChapterStage built from chapter.art
kind: feature
status: dropped
chapter: all
parent: T-0043
size: M
model: sonnet
depends: [T-0172]
files: [src/three/stages/ChapterStage.ts, src/three/stages/ChapterStage.test.ts, src/three/stages/backdrops.ts]
---
## Goal
Builds backdrop and slots from chapter.art; procedural backdrops as fallback; prop spin follows reduced motion (REDUCED_MOTION_FACTOR); no scale pop.

## Acceptance
- [ ] Memory baseline after two enter/exit cycles; reduced motion slows spin.
- [ ] three-disposal-reviewer clean.

Superseded by T-0413 (2026-12-01).
