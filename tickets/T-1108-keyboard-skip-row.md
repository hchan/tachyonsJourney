---
id: T-1108
title: Docs: KEYBOARD.md gets the set-piece Skip row
kind: docs
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [docs/KEYBOARD.md]
---
## Goal
Add a row to the Story screens table (around lines 22-29) for Big Bang and Wormhole: focus lands on Skip; Enter or Space presses it only after a fresh keydown on Skip; auto-repeat is cancelled; a key already held from the previous screen does nothing (T-1094, T-1099). Mouse and touch always work. Acceptance: the row matches onSkip, onSkipKey and onSkipKeyUp in BigBangScene.ts and WormholeScene.ts; docs-reviewer clean; only that file changes.
