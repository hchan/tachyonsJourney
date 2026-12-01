---
id: T-0465
title: ChapterStage drives the backdrop fade, with a memory test for every backdrop
kind: code
status: ready
chapter: none
size: S
model: sonnet
priority: normal
depends: [T-0426, T-0427]
files: [src/three/stages/ChapterStage.ts, src/three/stages/ChapterStage.test.ts]
---

## Goal

T-0426 gave each backdrop group a `userData.update(elapsedSeconds, reducedMotion)` fade, but nothing calls it.

1. `ChapterStage.update(timeMs)`: call the backdrop group's `userData.update?.(timeMs / 1000, this.reducedMotion)` each frame. Time-based, no per-frame increments.
2. Test: the call happens, and with reduced motion the level stays at 1.
3. Test: for every id in `BACKDROP_IDS`, build a `ChapterStage`, `dispose()`, and assert `renderer.info.memory` geometries and textures return to baseline (reuse the counters from `ChapterStage.test.ts` / `PlanetStage.memory.test.ts`).

Run `three-disposal-reviewer` after. Do NOT run Prettier outside these files.

## Acceptance

- New tests fail first, then pass. `corepack pnpm gate` exits 0.
