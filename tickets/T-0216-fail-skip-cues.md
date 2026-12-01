---
id: T-0216
title: Fail and skip cue recipes
kind: feature
status: ready
chapter: none
parent: none
size: S
model: sonnet
depends: []
files: [src/core/audio/recipes.ts, src/core/audio/recipes.test.ts]
---
## Goal
Audio plan: Opus, 2026-11-30. Pure data in src/core/audio; Phaser/DOM glue in src/game/audio. Scenes never touch the synth; mini-games never call the Director. MASTER_CAP 0.25. No network.
Add a gentle `fail` cue (soft falling sine, not a buzzer) and a neutral `skip` cue, each with a caption. Add a `CueId` union and `cueById()`.

## Acceptance
- [ ] Tests: every CueId resolves; fail has no square/sawtooth and peak <= success; reduced layers keep attack >= MIN_REDUCED_ATTACK_S.
- [ ] `corepack pnpm gate` green.
