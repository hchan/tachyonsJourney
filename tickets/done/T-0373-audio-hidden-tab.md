---
id: T-0373
title: "Sound pauses when the tab is hidden and resumes when it is visible again"
kind: code
status: done
chapter: none
size: S
model: sonnet
depends: []
files: [src/game/audio/SynthHost.ts, src/game/audio/SynthHost.test.ts, src/game/shell.ts, tickets/done/T-0373-audio-hidden-tab.md]
---
## Goal
Nothing in src/game listens for `visibilitychange`, so synth sound can keep playing in a hidden tab. When the page is hidden, suspend the AudioContext; when it is visible again, resume it, but only if the player's sound setting is on and we suspended it ourselves. Remove the listener on teardown.

## Acceptance
- [ ] A test (fail first) with the fake audio context: hidden suspends, visible resumes; a muted setting stays muted; teardown removes the listener.
- [ ] `corepack pnpm gate` passes.
