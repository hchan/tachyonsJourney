---
id: T-1301
title: ThreeStage resize and dispose edge cases
kind: test
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/three/ThreeStage.test.ts]
---
## Goal
resize ignores zero or negative width or height and ignores an OrthographicCamera. If scene.clear() throws, the error lands in the AggregateError and every owned resource is still freed. adopt of an empty iterable is a no-op. Tests only; run three-disposal-reviewer.
