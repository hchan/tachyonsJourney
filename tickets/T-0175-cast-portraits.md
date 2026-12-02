---
id: T-0175
title: Cast portraits: procedural orb plus face-sheet frames
kind: feature
status: dropped
chapter: all
parent: T-0043
size: M
model: sonnet
depends: [T-0174]
files: [src/game/actors/CastPortrait.ts, src/game/actors/CastPortrait.test.ts, src/game/actors/castCatalog.ts, src/game/scenes/StoryScene.ts]
---
## Goal
Characters stay drawn 2D faces on procedural orbs (recommended: readable at 128 px, one ~150 KB atlas, frame swaps look fine at the 30 fps cap). Molly, dinosaurs and props are GLBs. With no atlas the code-drawn face shows. Decided 2026-12-01: the owner confirmed 2D drawn faces on procedural orbs; Molly, dinosaurs and props stay 3D.

## Acceptance
- [ ] No atlas -> drawn face; face textures removed on shutdown; expression change is a frame swap.
- [ ] Tests fail with the module removed. corepack pnpm gate green.

## Closed (T-0831, 2026-12-01)
Dropped: depends on T-0174, which was dropped with T-0173 (ChapterStage).
