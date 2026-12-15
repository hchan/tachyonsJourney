---
id: T-1154
title: Pin the full hidden-then-visible synth unlock path
kind: task
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/audio/connectSynth.ts, src/game/audio/connectSynth.test.ts]
---
## Goal
From the review of T-1153. (1) The setHidden(true) call at creation in connectSynth.ts (about line 78) does nothing in practice: the context is null then and SynthHost reads the flag only in resumeIfOurs. Deleting it leaves the test green. Either add a test that fails without it, or drop the line and fix the comment. (2) Add a test for the full path: hidden at load, no unlock on a pointerdown, doc visibilityState becomes visible, a second pointerdown unlocks (state running) and the unlock listeners are removed (handlers.size 0). Acceptance: each new assertion fails when its guard is removed in a temp edit (show once, revert).
