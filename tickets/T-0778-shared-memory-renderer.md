---
id: T-0778
title: Share one MemoryRenderer test fake across the three memory tests
kind: task
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/three/testing/memoryRenderer.ts, src/game/scenes/TitleScene.memory.test.ts, src/game/scenes/EndingScene.memory.test.ts, src/three/PlanetStage.memory.test.ts]
---
## Goal
`MemoryRenderer` and `TestView` are copied into three test files.
## Acceptance
- [ ] `memoryRenderer.ts` exports both. The three tests import them and run green.
- [ ] `corepack pnpm depcruise` and `lint` are green.
## Notes / DO NOT
Keep the doc comment that lists what the fake does NOT model. Leave `ThreeHost.test.ts` and `StoryScene.memory.test.ts` alone (another builder is writing the latter); their migration is a follow-up.
