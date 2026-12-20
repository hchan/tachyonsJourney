---
id: T-1649
title: Finish the held-key list and Settings keys in KEYBOARD.md
kind: docs
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [docs/KEYBOARD.md]
---
## Goal
Line 9 lists where a held Enter or Space is ignored but misses ConfirmDialog.ts:93-96 and the FatalMessage Try again button (FatalMessage.ts:54-57). The Settings row (line 32) covers only the volume slider; add that the text-size radios are one Tab stop (SettingsPanel.ts:262). Grep src/game/ui for any other held-key guard and list it too. Do not list the browser's native radio arrow keys unless the doc's rules need it.

## Acceptance
- Every held-key guard in src/game/ui is named. Only the doc changes. Run docs-reviewer. Gate green.
