---
id: T-0228
title: Chapter pads follow the Director
kind: feature
status: ready
chapter: none
parent: none
size: S
model: sonnet
depends: [T-0155, T-0219, T-0218]
files: [src/game/audio/padRouter.ts, src/game/audio/padRouter.test.ts, src/game/audio/connectSynth.ts]
---
## Goal
Audio plan: Opus, 2026-11-30. Pure data in src/core/audio; Phaser/DOM glue in src/game/audio. Scenes never touch the synth; mini-games never call the Director. MASTER_CAP 0.25. No network.
A chapter flow event calls `setPad(CHAPTER_PADS[id])`; title and ending call `setPad(null)`. Replaces the old idea of editing StoryScene. connectSynth.ts is single-writer.

## Acceptance
- [ ] Tests: the same chapter does not restart its pad; listener removed on destroy; a pad requested before unlock starts after unlock.
- [ ] `corepack pnpm gate` green.
