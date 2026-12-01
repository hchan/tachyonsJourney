---
id: T-0152
title: Create one SynthHost and unlock it on the first gesture
kind: feature
status: ready
chapter: none
parent: none
size: M
model: sonnet
depends: []
files: [src/game/audio/connectSynth.ts, src/game/audio/connectSynth.test.ts, src/main.ts, docs/AUDIO.md]
---
## Goal
Audio plan: Opus, 2026-11-30. Pure data in src/core/audio; Phaser/DOM glue in src/game/audio. Scenes never touch the synth; mini-games never call the Director. MASTER_CAP 0.25. No network.
`connectSynth({win, game, director, createContext})` builds one SynthHost and puts it in the game registry as `synth`. It listens once, in capture phase, for pointerdown, pointerup, keydown and touchend on `win`, and calls `unlock()`; listeners are removed once the context is running (kept if resume() rejects). `setEnabled(!isMuted(settings))` at start and on every settings change (default: musicOn off silences all sound; owner question open). `destroy()` removes everything and calls `synth.destroy()`; main.ts creates it beside the shell and destroys it on game DESTROY. docs/AUDIO.md describes only what exists.

## Acceptance
- [ ] Fake-context tests: listeners removed after running, kept after a rejected resume, all removed on destroy even before unlock; mute ramps master to 0; master never above MASTER_CAP.
- [ ] `corepack pnpm gate` green.
