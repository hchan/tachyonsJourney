---
id: T-0024
title: Big Bang set piece (time-based beats, photosensitivity-safe)
kind: feature
status: draft
chapter: ch01
parent: none
size: M
model: sonnet
depends: [T-0012, T-0019]
files: [src/game/scenes/setpieces/BigBangScene.ts, src/core/bigbangBeats.ts, src/core/bigbangBeats.test.ts]
---
## Goal
Beats: 0 s bang + burst, 1.5 s caption THE BIG BANG, 5 s music, 10 s screaming tachyon grows about 1.8x per second while spinning to 0.9 of screen height. Flashes at most 3 per second; reduced-motion variant; skip button.

## Acceptance
- [ ] Beat-order and stop-condition tests; human check on timing.
