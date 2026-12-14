---
id: T-0324
title: Save the volume on release, not on every slider input
kind: code
status: done
chapter: none
parent: T-0318
size: S
model: sonnet
depends: [T-0318]
files: [src/game/Director.ts, src/game/Director.test.ts, src/game/shell.ts, src/game/shell.test.ts, src/game/ui/SettingsPanel.ts, src/game/ui/SettingsPanel.test.ts, tickets/done/T-0324-volume-live-save-on-release.md]
---
## Goal
During a volume slider drag the synth follows every `input` live, but localStorage is written only on `change` (release), on close, and on discrete changes (toggles, arrow keys). Today `Director.updateSettings` writes the save on every call, so a drag writes it dozens of times.

## Acceptance
- [ ] A drag of N `input` events causes N listener (synth volume) updates and one save write.
- [ ] Closing the panel mid-drag persists the last value.
- [ ] Existing behaviour and strings are unchanged.

## Notes / DO NOT
- Shape: `updateSettings(patch, { persist: false })` updates memory and notifies listeners without writing; SettingsPanel passes it for slider `input` and does a normal update on `change` and on close.
- Director.ts is single-writer: only this builder edits it.
