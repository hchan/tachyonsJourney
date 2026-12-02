---
id: T-0793
title: Pause menu and confirm dialog scroll at huge text
kind: bug
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/ui/PauseMenu.ts, src/game/ui/PauseMenu.test.ts, src/game/ui/ConfirmDialog.ts, src/game/ui/ConfirmDialog.test.ts]
---
## Goal
Neither file has an overflow rule. Give the menu body and the dialog box the same scroll rule as T-0792.
## Acceptance
- [ ] Tests check `max-height:100%` and `overflow-y:auto` on the menu panel and the dialog box. Fails today. `corepack pnpm gate` exits 0.
## Notes / DO NOT
Leave the Escape and alertdialog behaviour alone.
