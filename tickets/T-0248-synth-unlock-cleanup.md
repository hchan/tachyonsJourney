---
id: T-0248
title: SynthHost.unlock closes a new AudioContext if setup fails
kind: bug
status: ready
chapter: none
size: XS
model: sonnet
depends: [T-0220]
files: [src/game/audio/SynthHost.ts, src/game/audio/SynthHost.test.ts]
---

## Goal
Disposal review: if unlock() throws after creating the AudioContext (e.g. createGain fails) the context is never kept or closed, and connectSynth keeps listening, so each gesture makes another context (browsers cap them). Close the new context on setup failure.

## Acceptance
- [ ] Test: a fake context whose createGain throws is closed; a second unlock does not leave two open contexts. Fails today.
- [ ] Gate green.
