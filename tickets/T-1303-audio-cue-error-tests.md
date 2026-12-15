---
id: T-1303
title: Audio cue error paths
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/core/audio/recipes.test.ts, src/core/audio/bigbangCue.test.ts]
---
## Goal
cueById and bigBangCueById throw on an unknown id and the message includes the bad id. maxTransientsPerSecond([]) is 0. cueIdForBeat returns null for every silent beat in BIGBANG_BEATS.
