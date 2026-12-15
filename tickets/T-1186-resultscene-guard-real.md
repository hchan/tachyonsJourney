---
id: T-1186
title: Make the ResultScene skipped-vs-won guard real
kind: test
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/scenes/ResultScene.test.ts]
---
## Goal
From the T-1182 review. The guard passes by construction because StepSceneData has no outcome and FactCardView and ChapterRecapCard are mocked. Do not change Director. Rename the test to say it guards the future, and make the mocks record the data they receive so the kind-wording check covers the card inputs too.
