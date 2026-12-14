---
id: T-1029
title: Pause menu keeps Escape and the Tab loop after a click inside the dialog
kind: bug
chapter: none
parent: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/ui/PauseMenu.ts, src/game/ui/PauseMenu.test.ts]
---
## Goal
inDialog() is only true when focus is inside the dialog; a click on the heading or padding sends focus to body, then Escape does not close the menu and Tab leaves it. Set tabIndex -1 on the dialog root and treat body focus as inside only when the menu is not inert. Fail-first: open menu, focus body, press Escape, expect it to close; Escape must not close it while Settings is open on top.

Verify first that the gap still exists on master; if it does not, make no commit and report that.
