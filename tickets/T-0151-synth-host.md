---
id: T-0151
title: SynthHost on Web Audio, tested with a fake AudioContext
kind: feature
status: draft
chapter: none
parent: none
size: S
model: sonnet
depends: [T-0150]
files: [src/game/audio/SynthHost.ts, src/game/audio/fakeAudioContext.ts, src/game/audio/SynthHost.test.ts]
---
## Goal
One master gain never above MASTER_CAP. API: cue(recipe,{reduced}), setPad(recipe|null) with crossfade (same id is a no-op), setEnabled(bool) fading not cutting, unlock(), onCue(fn) returning unsubscribe, destroy(). The host alone creates and closes the AudioContext. No Phaser imports.

## Acceptance
- [ ] Fake-context tests: master gain never above 0.25; every node stopped and disconnected after release; destroy leaves no live nodes and closes the context; a cue while suspended is dropped.
- [ ] three-disposal-reviewer clean.
