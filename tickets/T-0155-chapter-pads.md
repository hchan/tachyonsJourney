---
id: T-0155
title: Chapter ambient pads keyed by chapter id
kind: feature
status: draft
chapter: all
parent: none
size: M
model: sonnet
depends: [T-0152]
files: [src/core/audio/pads.ts, src/core/audio/pads.test.ts, src/game/scenes/StoryScene.ts, src/game/scenes/StoryScene.test.ts, src/game/scenes/TitleScene.ts]
---
## Goal
PADS: Record<ChapterId, PadRecipe> (ch10 gets a neutral placeholder). StoryScene.create calls setPad(PADS[id]); Title calls setPad(null). Type import from types.ts only; no new Chapter field.

## Acceptance
- [ ] Test: every ChapterId has a pad; pad peak times master is at most 0.25; same chapter does not restart the pad.
- [ ] gate green.
