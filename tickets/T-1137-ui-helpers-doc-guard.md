---
id: T-1137
title: Doc guard for UI-HELPERS.md
kind: task
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/uiHelpersDoc.test.ts]
---
## Goal
Test-only, read-only on docs. Model on the existing keyboard doc test (find it with git grep -l KEYBOARD.md -- '*.test.ts'). Every src path and exported helper name in docs/UI-HELPERS.md exists in code. Acceptance: renaming a helper or listing a missing path turns it red; show it failing once against a temp edit, then revert the edit.
