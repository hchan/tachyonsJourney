---
id: T-1768
title: Sound for the wormhole and heart, and a full chapter 10 pad
kind: feature
status: ready
chapter: ch12-you-found-me
parent: none
priority: normal
size: M
model: sonnet
depends: []
files: [src/core/audio/wormholeCue.ts, src/core/audio/wormholeCue.test.ts, src/core/audio/pads.ts, src/core/audio/pads.test.ts, src/game/audio/cueRouter.ts, src/game/audio/cueRouter.test.ts, src/game/scenes/setpieces/WormholeScene.ts, src/game/scenes/setpieces/WormholeScene.test.ts, docs/AUDIO.md]
---
## Goal
The Big Bang set piece has sound, but the wormhole finale has only the background pad.

- New pure `src/core/audio/wormholeCue.ts`, shaped like `bigbangCue.ts`: `wormhole-swell` (caption "A soft swell as the wormhole glows") and `wormhole-heart` (caption "A warm, gentle chord"). Both have `reducedLayers` with attack at or above `MIN_REDUCED_ATTACK_S`. Tones stay under `HARMONIC_CEILING_HZ`.
- `cueRouter` plays both ids in a voice group, and `SOUND_CUE_STOP_EVENT` fades that group as well as the Big Bang's.
- `WormholeScene` emits the swell at the start and the heart cue at `HEART_START_MS`, each once. Skip and shutdown emit the stop event, and nothing is emitted later. In reduced motion both cues still play once each; the heart is already on screen, so its cue may come at the start of the hold.
- The natural end must not chop the heart chord: let it fade with the scene.
- `WORMHOLE_CAPTION` becomes "The wormhole glows, and a heart takes shape.", because T-1766 has the two step inside before this scene.
- `pads.ts`: chapter 10 is approved, so replace its placeholder. Use `[103.8, 155.6, 207.7]` at gain 0.15 and remove the comment. Update the row and the placeholder sentence in `docs/AUDIO.md`, and document the two new cues there.

## Acceptance
- Fails first: the router ignores `wormhole-swell`; the scene emits no cue; a pad test requires three or more notes and a gain of 0.15 or more for every chapter.
- Unknown ids are still ignored.
- Gate green, including build. three-disposal-reviewer checks the listeners and timers.
