---
id: T-0245
title: three.js buffer uses the same render scale as Phaser
kind: feature
status: ready
chapter: none
size: S
model: sonnet
depends: [T-0222]
files: [src/three/ThreeHost.ts, src/three/ThreeHost.test.ts, docs/THREE-BRIDGE.md]
---

## Goal
Resolution QA (T-0210, docs/qa/resolutions.md) found DOM overlays positioned against the window, not the canvas box. Plan: one .ui-root per game tracking the canvas box (reuses createStageFrame), CSS vars --ui-scale (canvas CSS width/1280 clamped 0.75..3), --stage-w, --stage-h on the root and html. QA: Phaser buffer is capped at 2560x1440 but three is not (3840x2160@1 gives a 3840 three buffer). Compute k = computeRenderScale(w, dpr) and set the three pixel ratio to min(1280k/w, maxPixelRatio), allowed below 1, so both canvases have the same buffer. Note the phone cost in the doc.

## Acceptance
- [ ] pixelRatioFor equivalent for (dpr 1, 3840x2160) gives 2/3 (today 1); 1920x1080@1.25 gives a 2560-wide buffer.
- [ ] three-disposal-reviewer clean. Gate green.
