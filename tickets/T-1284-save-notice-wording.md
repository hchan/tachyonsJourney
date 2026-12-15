---
id: T-1284
title: Friendlier save-notice wording
kind: content
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/ui/SaveWarning.ts, src/game/ui/SaveWarning.test.ts]
---
## Goal
Owner said "you decide" (2026-12-15). Decision: notice text becomes "Heads up! Your progress can't be saved on this device. You can keep playing." and the button label "Got it" (not "Dismiss"). Keep the Dismiss button's accessible name equal to its visible text. Update tests; keep role=status, 44px target, z-index. Run dialogue-tone-editor.
