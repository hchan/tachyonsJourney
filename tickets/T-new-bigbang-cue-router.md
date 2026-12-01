---
id: T-new
title: Route Big Bang cue ids to the synth
kind: feature
status: draft
chapter: ch01
parent: T-0154
size: S
model: sonnet
depends: [T-0154]
files: [src/game/audio/cueRouter.ts, src/game/audio/cueRouter.test.ts]
---
## Goal
BigBangScene now emits SOUND_CUE_EVENT with `bang`, `bigbang-swell` or `bigbang-whoosh` (recipes in src/core/audio/bigbangCue.ts). cueRouter accepts only success, fail and skip, so the Big Bang is silent until it also resolves these ids. Widen the router (and SynthHost.cue's recipe type if needed, or CueId in recipes.ts via a ticket naming it) to play BigBangCueRecipe with the registry reduced-motion flag.

## Acceptance
- [ ] Test: each of the three ids reaches synth.cue; unknown ids are still ignored.
- [ ] Owner confirms the soft whoosh in place of a scream.
