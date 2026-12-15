---
id: T-1304
title: castMaterial uniforms for every look
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/three/cast/castMaterial.test.ts]
---
## Goal
Loop over every entry in CAST_LOOKS: uBody equals look.body, uEyes equals look.eyes, uBlush is 0 or 1 matching look.blush; uOpen starts at 1; dispose() fires the dispose event.
