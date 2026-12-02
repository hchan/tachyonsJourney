---
id: T-0798
title: StoryScene memory test uses the shared MemoryRenderer fake
kind: task
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/scenes/StoryScene.memory.test.ts]
---
## Goal
StoryScene.memory.test.ts still defines its own `MemoryRenderer` and `TestView`, which duplicate `src/three/testing/memoryRenderer.ts` (T-0778). Import the shared ones and delete the local copies.
## Acceptance
- [ ] `grep -cE "^class (MemoryRenderer|TestView)" src/game/scenes/StoryScene.memory.test.ts` prints 0 (2 today).
- [ ] `corepack pnpm exec vitest run src/game/scenes/StoryScene.memory.test.ts` is green; `corepack pnpm gate` exits 0.
## Notes / DO NOT
Keep SceneEvents and other local helpers. Do not edit memoryRenderer.ts (T-0799 owns it).
