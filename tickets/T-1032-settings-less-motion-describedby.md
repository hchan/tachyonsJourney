---
id: T-1032
title: Settings: say why Less motion is locked
kind: task
chapter: none
parent: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/ui/SettingsPanel.ts, src/game/ui/SettingsPanel.test.ts]
---
## Goal
When the OS asks for reduced motion the box is disabled; give the explanatory note an id and link it with aria-describedby. Draft: owner checks wording.

Verify first that the gap still exists on master; if it does not, make no commit and report that.

Wording: "Your device asks for less motion, so this is on and locked." Keep it short; use existing settings strings style.
