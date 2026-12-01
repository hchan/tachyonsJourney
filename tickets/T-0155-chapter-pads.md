---
id: T-0155
title: Chapter pad data
kind: feature
status: ready
chapter: none
parent: none
size: S
model: sonnet
depends: []
files: [src/core/audio/pads.ts, src/core/audio/pads.test.ts]
---
## Goal
Audio plan: Opus, 2026-11-30. Pure data in src/core/audio; Phaser/DOM glue in src/game/audio. Scenes never touch the synth; mini-games never call the Director. MASTER_CAP 0.25. No network.
`CHAPTER_PADS: Record<ChapterId, PadRecipe>`; ch10 gets a neutral placeholder. Import the chapter id type only; add no field to Chapter (src/story/types.ts is not touched).

## Acceptance
- [ ] Tests: every CHAPTER_IDS entry has a pad; pad gain x MASTER_CAP <= 0.25; ids unique.
- [ ] `corepack pnpm gate` green.
