---
id: T-1417
title: QA matrix compares the three buffer to Phaser's, but ThreeHost caps its pixel ratio at 2 on purpose
kind: ci
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [tools/qa/resolutions.ts, tools/qa/resolutions.test.ts]
---
## Goal
ThreeHost caps the back canvas pixel ratio at DEFAULT_MAX_PIXEL_RATIO = 2 to protect phone fill-rate (src/three/ThreeHost.ts, docs/THREE-BRIDGE.md line 93), so at 390x844@3, 768x1024@2 and 844x390@3 the 3D buffer is smaller than Phaser's by design. The matrix check requires equal buffers and reports a BUG. Decision (the owner said 'you decide'): keep the cap, relax the check to 'three buffer is at most the Phaser buffer, and equals it when the ratio is under the cap'. Find the check (the planner said tools/qa/resolutions.ts; confirm). Fails first: a test that a smaller-by-cap three buffer passes and a larger one fails. Do not edit src/three.
