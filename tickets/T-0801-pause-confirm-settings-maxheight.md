---
id: T-0801
title: Pause, confirm and settings panels take their max-height from the stylesheet
kind: bug
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/ui/PauseMenu ConfirmDialog SettingsPanel.ts, src/game/ui/PauseMenu ConfirmDialog SettingsPanel.test.ts]
---
## Goal
index.html styles every [role="dialog"] and [role="alertdialog"] as fixed, centred, `max-height: calc(100dvh - 2rem)`, `overflow-y: auto`. These roots (PauseMenu ConfirmDialog SettingsPanel) set an inline `style.maxHeight = '100%'` (T-0792/T-0793, and earlier SettingsPanel), which beats the stylesheet and removes the 1rem gap at the screen edges at huge text. Drop the inline max-height and keep `overflowY = 'auto'` and `boxSizing = 'border-box'`.
## Acceptance
- [ ] First confirm each root has role dialog or alertdialog; if one does not, keep its inline max-height and say so in the report.
- [ ] Each test asserts `root.style.maxHeight` is '' and `overflowY` is 'auto' (fails today; update the existing '100%' assertions).
- [ ] Focus order, Escape and safe-area padding unchanged. `corepack pnpm gate` exits 0.
## Notes / DO NOT
Do not touch index.html, panels.a11y.contract.test.ts or docs/ACCESSIBILITY.md.
