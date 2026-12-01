---
id: T-0217
title: Mini-games emit sound cue events
kind: feature
status: ready
chapter: none
parent: none
size: S
model: sonnet
depends: [T-0216]
files: [src/core/audio/cueEvents.ts, src/game/minigames/MiniGameScene.ts, src/game/minigames/MiniGameScene.test.ts]
---
## Goal
Audio plan: Opus, 2026-11-30. Pure data in src/core/audio; Phaser/DOM glue in src/game/audio. Scenes never touch the synth; mini-games never call the Director. MASTER_CAP 0.25. No network.
New `SOUND_CUE_EVENT` constant in src/core/audio/cueEvents.ts. MiniGameScene emits it on `game.events`: `success` on first win, `fail` in fail(), `skip` only when skip() succeeds; unavailable() stays silent.

## Acceptance
- [ ] Tests: one event per outcome, none after the game is finished; no Director import (depcruise passes).
- [ ] `corepack pnpm gate` green.
