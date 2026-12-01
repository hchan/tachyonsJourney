---
id: T-0154
title: Big Bang cue made in code within flash and reduced-motion limits
kind: feature
status: draft
chapter: ch01
parent: none
size: M
model: sonnet
depends: [T-0218]
files: [src/core/audio/bigbangCue.ts, src/core/audio/bigbangCue.test.ts, src/game/scenes/setpieces/BigBangScene.ts, src/game/scenes/setpieces/BigBangScene.test.ts]
---
## Goal
Recipes for the bang, music and scream beats; swell follows FLASH_FADE_MS. Remove every this.sound call and pendingAudio from BigBangScene; emit SOUND_CUE_EVENT (T-0217) instead of calling the synth. Do not edit assets.ts or LICENSES.md (T-0092). Default: soft rising whoosh instead of a scream (owner to confirm).

## Acceptance
- [ ] Test: at most 3 transients per second; reduced version has no attack under 150 ms and a lower peak; no cue plays past release after shutdown.
- [ ] walkthrough test passes; three-disposal-reviewer clean.
