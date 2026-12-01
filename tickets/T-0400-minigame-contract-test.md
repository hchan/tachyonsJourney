---
id: T-0400
title: Cross-game contract test: nobody loses, listeners cleaned up
kind: test
status: ready
chapter: none
size: S
model: sonnet
depends: []
files:
  - src/game/minigames/allGames.contract.test.ts
  - src/game/minigames/testing/sceneHarness.ts
---

## Goal

One test that loops over every scene in `MINIGAME_SCENES` (`src/game/scenes/minigameMap.ts`): two misses show Skip, Skip reports `skipped` through the shared contract, and shutdown removes every key, pointer and window listener and the scene's DOM nodes. First read `src/game/noGameOver.test.ts` and do not duplicate it; extend coverage only. Change `sceneHarness.ts` only if a helper is missing.

## Acceptance

- The test fails first against a deliberately broken stub scene (kept in the test file), then passes for every real scene.
- `corepack pnpm gate` exits 0.
