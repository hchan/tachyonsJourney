---
id: T-1153
title: Synth starts hidden when the page loads in a background tab
kind: bug
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/audio/connectSynth.ts, src/game/audio/connectSynth.test.ts]
---
## Goal
shell.ts calls synth.setHidden only in the visibilitychange handler. connectSynth never reads doc.visibilityState at creation, so a tab opened in the background (restored session, middle-click) can play sound until its first visibility event. Read doc.visibilityState once in connectSynth and call synth.setHidden(true) if hidden. Acceptance: connectSynth with a fake doc whose visibilityState is 'hidden', then play a cue or unlock: synth must be hidden (no sound, context not resumed). Red before the fix. Teardown of any new listener unchanged.
