---
id: T-1461
title: KEYBOARD.md says the pause keys ignore auto-repeat
kind: docs
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [docs/KEYBOARD.md]
---
## Goal
The pause rows (docs/KEYBOARD.md ~l.19-20) omit T-1442 behaviour: `src/game/ui/PauseMenu.ts:239-240` ignores repeated Escape/P presses, and :134-136 swallows a held Enter/Space so it cannot click a button. Add this to those rows and to the intro cases (~l.7-9), keeping the table column widths consistent. Describe only what exists.
