---
id: T-1748
title: Cast bowtie colour as a named constant and uniform
kind: task
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/three/cast/castMaterial.ts, src/three/cast/castMaterial.test.ts]
---
## Goal
The cast shader hard-codes `vec3(0.541, 0.302, 1.0)` for the bowtie and its comment says the colour comes "from the palette", which is false. Export `BOWTIE_COLOUR`, pass it as a `uBowtie` uniform, and make the comment say where the value comes from. Check whether the value matches a palette entry in the repo; if it does, import that instead of repeating the number (only if the import does not break the `src/three` boundary rules).

## Acceptance
- Fails first: the material has `uniforms.uBowtie` equal to `BOWTIE_COLOUR`, and the shader source contains no `0.541`.
- The rendered colour is unchanged (same value).
- Gate green.

## Notes / DO NOT
- Do not create a new material per frame; uniforms must not leak. three-disposal-reviewer runs after landing.
