---
id: T-0220
title: Sound settings data - separate toggles and a volume level
kind: feature
status: ready
chapter: none
parent: none
size: M
model: sonnet
depends: [T-0152]
files: [src/story/types.ts, src/core/contracts.ts, src/core/save.ts, src/core/settings.ts, src/core/settings.test.ts, src/core/save.test.ts, src/game/audio/SynthHost.ts, src/game/audio/SynthHost.test.ts]
---
## Goal
Owner decision 2026-11-30: "toggle for all possibilities" and "I want a volume-slider".
Settings gain: `soundOn` (master: off silences everything), `musicOn` (chapter pads only), `effectsOn` (cues and clicks), and `volume` (0..1, default 0.8). `isMuted(settings)` now means `!soundOn`; add `musicAllowed(s)` = soundOn && musicOn and `effectsAllowed(s)` = soundOn && effectsOn.
Saves: migrate old saves (old `musicOn:false` meant all sound off, so map it to `soundOn:false, musicOn:true, effectsOn:true`); unknown or bad values fall back to defaults; bump the save version if the save code has one.
SynthHost: `setVolume(v)` sets master = MASTER_CAP x clamp(v,0,1) with a short ramp, never above MASTER_CAP; `setMusicEnabled(on)` fades the pad bus; `setEffectsEnabled(on)` drops cues (onCue listeners still get `played:false`).
src/story/types.ts is a shared file: this ticket is its only writer. Do not edit SettingsPanel.ts, shell.ts or connectSynth.ts (T-0230).

## Acceptance
- [ ] Tests: defaults; old-save migration; bad values; master never above MASTER_CAP at volume 1; music off stops the pad, effects off drops cues.
- [ ] `corepack pnpm gate` green.
