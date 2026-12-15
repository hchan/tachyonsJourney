---
id: T-1174
title: One disposal contract over all ThreeStage subclasses
kind: test
chapter: none
status: ready
priority: medium
size: S
model: sonnet
depends: []
files: [src/three/stages/allStages.contract.test.ts, src/three/testing/memoryRenderer.ts]
---
## Goal
The fake memoryRenderer counts only geometries and textures, so a leaked material passes every memory test. New contract test: build each ThreeStage subclass (PlanetStage, ChapterStage, EndingBackdropStage; EndingBackdropStage lives in src/game/scenes/EndingScene.ts and needs the Phaser mock), render once, dispose, and check memory is at baseline, every material had dispose called, and the stage list matches a source scan for extends ThreeStage. Stub stage leaking a MeshBasicMaterial must fail. Run three-disposal-reviewer afterwards.
