---
id: T-0020
title: Spike: two canvases (three behind transparent Phaser) pass/fail
kind: spike
status: ready
chapter: none
parent: none
size: M
model: opus
depends: [T-0006]
files: [src/three/ThreeHost.ts, src/three/ThreeStage.ts, src/three/stages/PlanetStage.ts, src/three/ThreeHost.test.ts]
---
## Goal
Time-boxed. Lazy ThreeHost (dynamic import of three), one renderer, DPR and size synced to Phaser, pause when hidden; a procedural planet behind the Title. Pass/fail: aligned within 1 CSS px after 10 resizes and orientation changes, taps hit Phaser sprites, 55+ fps on a real iPhone, alpha blends correct, 50 enter/exit cycles return renderer.info.memory to baseline with one context. Fail means plan B: bake 3D to sprites/video and drop real-time three.

## Acceptance
- [ ] Results recorded in the ticket; build shows three as its own chunk.
