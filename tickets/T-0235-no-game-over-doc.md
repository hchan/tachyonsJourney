---
id: T-0235
title: Bring docs/NO-GAME-OVER.md up to date
kind: docs
status: ready
chapter: none
size: XS
model: sonnet
depends: []
files: [docs/NO-GAME-OVER.md]
---

## Goal
Lines 14-15 say no UI calls eraseSave and there is no Menu button. Both exist now: Title erase goes through openConfirm (TitleScene.ts) and the Menu button is in shell.ts. Name the tests that cover them. Leave the hint row alone (T-0130).

## Acceptance
- [ ] Every code path and test the doc names exists (grep-check each).
- [ ] docs-reviewer finds no broken path.
