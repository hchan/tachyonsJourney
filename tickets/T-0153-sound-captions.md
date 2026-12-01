---
id: T-0153
title: Captions for cue sounds
kind: feature
status: ready
chapter: none
parent: none
size: S
model: sonnet
depends: [T-0228]
files: [src/game/ui/SoundCaption.ts, src/game/ui/SoundCaption.test.ts, src/game/audio/connectSynth.ts]
---
## Goal
Audio plan: Opus, 2026-11-30. Pure data in src/core/audio; Phaser/DOM glue in src/game/audio. Scenes never touch the synth; mini-games never call the Director. MASTER_CAP 0.25. No network.
A role=status DOM line fed by `synth.onCue`: at most one caption per second, newest replaces older. Unsubscribe and remove the node on destroy. connectSynth.ts is single-writer.

## Acceptance
- [ ] Tests with fake DOM: rate limit, replacement, teardown.
- [ ] `corepack pnpm gate` green.
