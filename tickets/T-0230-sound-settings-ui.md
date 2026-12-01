---
id: T-0230
title: Settings panel - sound, music and effects toggles plus a volume slider
kind: feature
status: ready
chapter: none
parent: T-0220
size: M
model: sonnet
depends: [T-0220, T-0153]
files: [src/game/ui/SettingsPanel.ts, src/game/ui/SettingsPanel.test.ts, src/game/shell.ts, src/game/shell.test.ts, src/game/audio/connectSynth.ts, src/game/audio/connectSynth.test.ts, docs/AUDIO.md]
---
## Goal
Owner decision 2026-11-30: a toggle for every option and a volume slider.
SettingsPanel: three labelled checkboxes ("Sound", "Music", "Sound effects") and an `<input type="range">` "Volume" (0-100, step 5) with a visible percentage and `aria-valuetext`. When Sound is off, Music, Effects and Volume are disabled but keep their values. DOM text, keyboard reachable, at least 44px targets, fits a 390x219 frame and a 2560x1440 screen.
connectSynth: on each settings change call setEnabled(soundOn), setMusicEnabled, setEffectsEnabled, setVolume. Changing the slider plays one `click` cue (rate-limited) so kids hear the new level.
Update docs/AUDIO.md (describe only what exists). connectSynth.ts is single-writer: start only after T-0153 has landed.

## Acceptance
- [ ] Fake-DOM tests: each control changes the right setting; Sound off disables the others; slider keyboard arrows change volume; settings persist through save.
- [ ] `corepack pnpm gate` green.
