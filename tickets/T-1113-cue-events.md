---
id: T-1113
title: Test: pin the sound-cue event constants
kind: task
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/core/audio/cueEvents.test.ts]
---
## Goal
New test file: pin SOUND_CUE_EVENT, SOUND_CUE_STOP_EVENT and BIGBANG_CUE_GROUP, and check success, fail and skip are real ids in recipes.ts. Acceptance: renaming a constant or dropping a recipe id turns it red.
