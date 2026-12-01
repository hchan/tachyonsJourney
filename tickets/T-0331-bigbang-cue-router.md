---
id: T-0331
title: Route Big Bang cue ids to the synth, and stop them on skip
kind: feature
status: draft
chapter: ch01
parent: T-0154
size: S
model: sonnet
depends: [T-0154]
files: [src/game/audio/cueRouter.ts, src/game/audio/cueRouter.test.ts, src/game/audio/SynthHost.ts, src/game/audio/SynthHost.test.ts, src/core/audio/cueEvents.ts, src/game/scenes/setpieces/BigBangScene.ts, src/game/scenes/setpieces/BigBangScene.test.ts]
---
## Goal
BigBangScene now emits SOUND_CUE_EVENT with `bang`, `bigbang-swell` or `bigbang-whoosh` (recipes in src/core/audio/bigbangCue.ts). cueRouter accepts only success, fail and skip, so the Big Bang is silent until it also resolves these ids. Widen the router (and SynthHost.cue's recipe type if needed) to play BigBangCueRecipe with the registry reduced-motion flag.

Review finding (T-0154): cues are fire-and-forget. The old code stopped its sounds on teardown; now a skip or leaving the scene after about 5 s leaves the swell (about 6 s) and the whoosh sounding after the scene is gone. Add a stop event in cueEvents.ts, emit it from BigBangScene `finish` and `teardown`, and have the router and SynthHost fade out (short ramp, no click) the voices those cues started. While here, guard `emitCue` on `this.refs` as well as `finished`, and drop the brittle regex test that greps the scene source for `this.sound`.

## Acceptance
- [ ] Test: each of the three ids reaches synth.cue; unknown ids are still ignored.
- [ ] Test: skip or shutdown during the swell stops its voices (fake AudioContext), with a ramp rather than a hard cut.
- [ ] Owner confirms the soft whoosh in place of a scream.
