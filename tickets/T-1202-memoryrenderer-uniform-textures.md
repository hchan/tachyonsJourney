---
id: T-1202
title: Fake renderer counts textures in ShaderMaterial uniforms
kind: test
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/three/testing/memoryRenderer.ts, src/three/testing/memoryRenderer.test.ts]
---
## Goal
Count textures held in material.uniforms (including arrays) as uploads, and fix the comment that says they are not counted. Red first: a ShaderMaterial with a DataTexture uniform, rendered then leaked, must stay above baseline (reads 0 today). No uniform textures exist yet (castMaterial.test.ts forbids them), so this is a guard for later.
