---
id: T-1358
title: Check RELEASE-CHECKLIST D11 and KEYBOARD placeholder lines against code
kind: docs
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [docs/RELEASE-CHECKLIST.md, docs/KEYBOARD.md]
---
## Goal
D11 says all 11 written chapters have a real mini-game and KEYBOARD.md line ~35 mentions the placeholder scene. Chapter 10 now has data and tests. Compare both lines with src/game/scenes/minigameMap.ts and each chapter status and fix only what is wrong. D11 may be an owner decision: annotate it, do not change the decision itself.
