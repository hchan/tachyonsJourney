---
id: T-1660
title: Release Dodge and String pointer drags on blur
kind: bug
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/dodge/DodgeGame.ts, src/game/minigames/string/StringGame.ts, src/game/minigames/dodge/DodgeGame.test.ts, src/game/minigames/string/StringGame.test.ts]
---
## Goal
T-1589 released held keys only. In Dodge, dragging and target stay set if the pointer comes up while blurred, so a later pointermove steers the ship. FIRST check Phaser's InputManager: if Phaser already sends pointerupoutside or cancel on blur, STOP and report (ticket will be dropped). Otherwise clear the drag state in the existing releaseHeldInput() overrides in both games. If MiniGameScene.ts needs a comment change, STOP and report instead of editing it.

## Acceptance
- emit pointerdown, then game 'blur', then pointermove: ship target stays null (fails first). Same for String. Whole-folder vitest src/game/minigames, typecheck, lint. code-reviewer and three-disposal-reviewer afterwards.
