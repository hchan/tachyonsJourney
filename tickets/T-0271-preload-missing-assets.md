---
id: T-0271
title: Preload keeps going when assets are missing
kind: feature
status: ready
chapter: none
size: S
model: sonnet
depends: []
files: [src/game/scenes/PreloadScene.ts, src/game/scenes/PreloadScene.test.ts, docs/RELEASE-CHECKLIST.md]
---

## Goal
PreloadScene.ts has no load-error handler; a public build that leaves out an uncleared asset (music, Stoney Billy font) would break. On FILE_LOAD_ERROR record the missing key and still go to the Title; code that uses an asset checks it exists.

## Acceptance
- [ ] Test with a fake failing loader still reaches the Title and lists the missing keys (fails today).
- [ ] Gate green.
