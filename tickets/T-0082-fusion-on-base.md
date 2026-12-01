---
id: T-0082
title: Move FusionGame (ch2) onto MiniGameScene and the attempt panel
kind: task
status: draft
chapter: ch02
parent: T-0046
size: S
model: sonnet
depends: [T-0080, T-0081]
files: [src/game/minigames/fusion/FusionGame.ts, src/game/minigames/fusion/FusionGame.test.ts]
---
## Goal
FusionGame predates the base class: it extends `Phaser.Scene`, has its own `MINIGAME_FINISH_EVENT` and its own retry and skip buttons. Make it extend `MiniGameScene`, use `missed()` from T-0081 and drop the duplicates. Keep the standalone `?scene=fusion` init and the `FUSION_SCENE_KEY` value.

## Acceptance
- [ ] `FusionGame.test.ts` (Phaser mocked, as in `MiniGameScene.test.ts`) checks that FusionGame is a `MiniGameScene` and that two misses offer a skip. It fails before the change.
- [ ] `corepack pnpm gate` passes; human check in `dev`: ch02 still plays, misses show the shared panel.

## Notes / DO NOT
- Do not change `src/core/fusion.ts` or its tests; if `canSkip` or `hintFor` become unused, file a T-new follow-up.
