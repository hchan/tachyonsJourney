---
id: T-1399
title: Save warning is announced and returns focus on dismiss
kind: fix
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/ui/SaveWarning.ts, src/game/ui/SaveWarning.test.ts]
---
## Goal
SaveWarning.ts ~20 builds a role=status element with text already in it (may go unannounced) and dismissing (~42-45) removes the focused button so focus drops to the body. Append the element empty, set the text after it is in the page, and on dismiss restore focus to the previously focused element. Tests, failing first: after dismissing with the button focused, focus is on the earlier element not the body; text is set after the element is appended. Do not move the warning's position.
