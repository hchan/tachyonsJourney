---
id: T-0318
title: Polish sound settings after code review
kind: code
status: ready
chapter: none
parent: T-0230
size: S
model: sonnet
depends: [T-0230]
files: [src/game/ui/SettingsPanel.ts, src/game/ui/SettingsPanel.test.ts, src/game/audio/connectSynth.ts, src/game/audio/connectSynth.test.ts, src/game/Director.test.ts, tickets/T-0318-sound-settings-polish.md]
---
## Goal
Fix the code-reviewer findings on T-0230 (sound settings).

## Acceptance
- [ ] The volume percentage is not part of the slider's accessible name.
- [ ] The volume-preview click throttle adds a trailing click for the final value; destroy() cancels it.
- [ ] A slider drag reports to onChange once per pause (and at release), so the Director does not save on every `input` event.
- [ ] A test shows soundOn, effectsOn, musicOn and volume survive write, reload and sanitising.

## Notes / DO NOT
- Do not edit Director.ts (single-writer). A separate "live but unsaved" volume path would need a Director change; a debounce in the panel was used instead.
