---
id: T-0325
title: Scenes check an asset exists before using it
kind: feature
status: draft
chapter: none
size: S
model: sonnet
depends: [T-0271]
files: [src/game/scenes/setpieces/BigBangScene.ts, src/game/scenes/setpieces/BigBangScene.test.ts]
---

## Goal
T-0271 lets Preload carry on when a file is missing (registry key `missingAssets`). BigBangScene
still calls `sound.add(key)` and uses the `particle` texture unchecked, which throws if the file
is absent. Check `this.cache.audio.exists(key)` and `this.textures.exists('particle')` first and
skip silently (no message needed; the Big Bang still fades and finishes).

## Acceptance
- [ ] Test with the audio and particle missing: the scene still completes.
- [ ] Gate green.
