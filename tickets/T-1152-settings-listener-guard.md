---
id: T-1152
title: One throwing settings listener must not block the others
kind: bug
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/Director.ts, src/game/Director.test.ts]
---
## Goal
Director.updateSettings (about line 184) loops settingsListeners with no try/catch, while the flow-listener loop (about line 204) guards each call and has a test (Director.test.ts about line 451). If the shell apply or the panel update throws, the synth listener never runs and a mute or volume change is dropped. Wrap each listener call the same way as the flow loop. Acceptance: register a throwing onSettingsChange listener then a recording one, call updateSettings({ soundOn: false }); expect no throw, the second listener receives the new settings, storage holds them. Red before the fix. Director.ts is a shared file: no other agent touches it.
