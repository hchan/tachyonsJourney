---
id: T-0152
title: Install SynthHost, unlock on first gesture, follow musicOn
kind: feature
status: draft
chapter: none
parent: none
size: M
model: sonnet
depends: [T-0151]
files: [src/game/audio/connectSynth.ts, src/game/audio/connectSynth.test.ts, src/main.ts, docs/AUDIO.md]
---
## Goal
connectSynth({win, game, director, synth}): registry key synth, getSynth(registry) (no-op host if none), resume on first pointerdown/keydown, setEnabled(settings.musicOn) on settings change. main.ts calls it and tears down on game DESTROY. docs/AUDIO.md describes what exists, marks T-0153..T-0155 (planned). musicOn currently means all sound (isMuted); owner to confirm.

## Acceptance
- [ ] Test: musicOn off fades master to 0; gesture listeners removed after unlock and on destroy.
- [ ] Do not touch shell.ts, Director.ts, package.json. gate green.
