---
id: T-1662
title: Reword the releaseHeldInput comment now that drags are released too
kind: task
status: ready
chapter: none
parent: none
priority: low
size: S
model: sonnet
depends: []
files: [src/game/minigames/MiniGameScene.ts]
---
## Goal
The doc comment on releaseHeldInput (about line 276) says "keys only, not pointer drags". Since T-1660, Dodge and String also clear pointer-drag state there. Reword the comment only: "Clear every held-input flag (keys, and pointer drags where a game tracks them)". No code change.

## Acceptance
- Comment-only diff. Whole-folder vitest src/game/minigames, typecheck, lint.
