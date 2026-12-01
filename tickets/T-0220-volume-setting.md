---
id: T-0220
title: Volume setting (owner decision)
kind: feature
status: draft
chapter: none
parent: none
size: L
model: sonnet
depends: [T-0152]
files: [src/story/types.ts, src/core/contracts.ts, src/core/save.ts, src/core/settings.ts, src/game/ui/SettingsPanel.ts, src/game/audio/SynthHost.ts, src/game/audio/connectSynth.ts]
---
## Goal
Audio plan: Opus, 2026-11-30. Pure data in src/core/audio; Phaser/DOM glue in src/game/audio. Scenes never touch the synth; mini-games never call the Director. MASTER_CAP 0.25. No network.
DRAFT until the owner answers: does musicOn mute everything, and should music and effects get separate toggles/volume? If approved, split into a data ticket and a UI ticket. SynthHost.setVolume: master = MASTER_CAP x volume.

## Acceptance
- [ ] Split before building.
- [ ] `corepack pnpm gate` green.
