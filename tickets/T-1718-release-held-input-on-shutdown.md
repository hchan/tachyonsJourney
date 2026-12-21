---
id: T-1718
title: Drop held input when a mini-game shuts down
kind: bug
status: ready
chapter: none
parent: none
priority: high
size: S
model: sonnet
depends: []
files: [src/game/minigames/MiniGameScene.ts, src/game/minigames/dodge/DodgeGame.ts, src/game/minigames/heldAcrossStart.contract.test.ts, docs/TESTING.md]
---
## Goal
Phaser reuses the scene object across starts. Dodge's `keys` (`dodge/DodgeGame.ts` ~79) and `dragging` (~70) are only cleared by `releaseHeldInput` (~133-137), which the base runs on blur, pause or hidden tab (`MiniGameScene.ts` ~147-165) but never on shutdown; `resetAttempt` (~98-113) does not clear them either. If a kid is holding an arrow key or dragging when Dodge ends, the key-up is lost and on a replay the ship steers by itself or follows the mouse with no press.
Fix: call `this.releaseHeldInput()` at the start of the base `onShutdown`, and clear `keys` and `dragging` in Dodge's `resetAttempt`. Platformer already does this right (`platformer/PlatformerGame.ts` ~72-73, ~92-93).

## Acceptance
- [ ] Fails first: new `heldAcrossStart.contract.test.ts` uses `createSceneHarness` on DodgeGame: press ArrowRight, shut down without key-up, start again, run `update` a few frames, assert the player x has not moved. Same for pointer-down with no pointer-up. Both fail before the fix.
- [ ] A retry after a miss starts with the ship still even if a key was held.
- [ ] `releaseHeldInput` in shutdown never touches DOM that is already removed (order it before DOM removal).
- [ ] `corepack pnpm test`, typecheck, lint, depcruise pass.

## Notes / DO NOT
- Read `node_modules/phaser/skills/scenes/SKILL.md` first.
- `MiniGameScene.ts` is the base of every game; nothing else in flight edits it. Only these three files. If another game needs the same fix, list it in followups (T-1721 will catch them).
