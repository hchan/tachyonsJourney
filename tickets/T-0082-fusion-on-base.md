---
id: T-0082
title: Move FusionGame (ch2) onto MiniGameScene and the attempt panel
kind: task
status: draft
chapter: ch02
parent: T-0046
size: S
model: sonnet
depends: [T-0255]
files: [src/game/minigames/fusion/FusionGame.ts, src/game/minigames/fusion/FusionGame.test.ts]
---
## Goal
FusionGame predates the base class: it extends `Phaser.Scene`, has its own `MINIGAME_FINISH_EVENT` and its own retry and skip buttons. Make it extend `MiniGameScene`, use `missed()` from T-0081 and drop the duplicates. Keep the standalone `?scene=fusion` init and the `FUSION_SCENE_KEY` value.

## Acceptance
- [ ] `FusionGame.test.ts` (Phaser mocked, as in `MiniGameScene.test.ts`) checks that FusionGame is a `MiniGameScene` and that two misses offer a skip. It fails before the change.
- [ ] `corepack pnpm gate` passes; human check in `dev`: ch02 still plays, misses show the shared panel.

## Notes / DO NOT
- Do not change `src/core/fusion.ts` or its tests; if `canSkip` or `hintFor` become unused, file a T-new follow-up.

## Plan notes (2026-11-30, supersedes conflicting text above)
Extend MiniGameScene, use missed(), drop local MINIGAME_FINISH_EVENT and own buttons; keep standalone init for ?scene=fusion; keep T-0212 stage frame overlay. Use the T-0255 scene harness for tests. Mini-games report via MiniGameScene (win/missed/fail), never the Director; nobody loses; time-based motion; teardown on shutdown, restart twice safe. Acceptance: instanceof MiniGameScene; two misses offer Skip; T-0217 sound cues fire.
