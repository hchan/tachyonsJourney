---
id: T-0426
title: Chapter backdrop variety
kind: feature
status: ready
chapter: all
size: S
model: sonnet
depends: []
files: [src/three/stages/backdrops.ts, src/three/stages/backdrops.test.ts]
---

## Goal

`src/three/stages/backdrops.ts` (from T-0413) has few looks. Add procedural backdrops with ids `bigbang-glow`, `nebula`, `planet` (reuse the exported `planetPixels` from PlanetStage), `galaxies`, `star-core`. Brightness changes are slow fades by time, never more than 3 per second, no large saturated red. Small textures (512 px max), counted and freed. Keep existing ids working.

Do NOT run Prettier outside these files. No dependency changes. Run `corepack pnpm gate`. Then three-disposal-reviewer runs.

## Acceptance

- Every id builds; textures and geometries return to 0 after dispose; a test checks the fade function's rate. Gate exits 0.
