---
id: T-1951
title: Move the backdrop texture painters into their own module
kind: task
status: draft
chapter: all
parent: T-1933
priority: low
size: S
model: sonnet
depends: [T-1935]
files: [src/three/stages/backdrops.ts, src/three/stages/backdropPixels.ts, src/three/stages/backdrops.test.ts]
---

## Goal

`backdrops.ts` is about 1000 lines: pure pixel painting (noise, glows, galaxies, nebula, planet shading, star colours) and three.js scene building in one file. Move the painters, which need no three.js, into `backdropPixels.ts`, so each file has one job. Pictures and behaviour stay the same.

## Acceptance

- [ ] `backdropPixels.ts` imports neither three nor Phaser; `backdrops.ts` keeps its current exports (re-export what moved), so no other importer changes.
- [ ] Existing backdrop tests pass unchanged; gate green.

## Notes / DO NOT

- A move only: no change to any picture, colour, size or motion.
- Galaxy pictures are the slowest to build (about 90 ms headless on the laptop for the `galaxies` backdrop); measure before and after, do not tune here.
