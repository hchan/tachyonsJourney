---
id: T-1176
title: Stage contract scan must find indirect ThreeStage subclasses
kind: test
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/three/stages/allStages.contract.test.ts, src/three/testing/memoryRenderer.ts]
---
## Goal
From the review of T-1174. The source scan regex only matches classes extending ThreeStage directly, so a subclass of ChapterStage, PlanetStage or EndingBackdropStage, or an aliased import, is missed silently. Extend the scan to iterate: collect names found, then match extends any of them until the set stops growing, and assert the set equals FACTORIES. Add a self-check on a text fixture with an indirect subclass. Also note in the materials getter doc comment that unrendered materials and ShaderMaterial uniform textures are not counted.
