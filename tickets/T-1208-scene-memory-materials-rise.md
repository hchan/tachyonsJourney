---
id: T-1208
title: Scene memory tests: assert materials rose before shutdown, cover restart and stages
kind: test
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/scenes/StoryScene.memory.test.ts, src/game/scenes/TitleScene.memory.test.ts, src/game/scenes/EndingScene.memory.test.ts, src/game/scenes/EndingScene.restart.test.ts, src/three/PlanetStage.memory.test.ts]
---
## Goal
From the three-disposal review of T-1201. Add expect(renderer.materials).toBeGreaterThan(0) before the shutdown emit in the Story, Title and Ending memory tests so they cannot pass vacuously. Also assert materials return to baseline in EndingScene.restart.test.ts (create, create, shutdown) and in PlanetStage.memory.test.ts. If a rise is genuinely 0 for a scene, report it, do not weaken the test.
