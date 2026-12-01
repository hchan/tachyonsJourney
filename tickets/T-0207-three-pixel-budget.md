---
id: T-0207
title: ThreeHost pixel budget
kind: code
status: ready
chapter: none
parent: none
size: S
model: sonnet
depends: []
files: [src/three/ThreeHost.ts, src/three/ThreeHost.test.ts]
---
## Goal
MUST-HAVE (owner, 2026-11-30): the game supports many resolutions, up to 1440p (2560x1440) and beyond. Plan: Opus, 2026-11-30 (fixed 1280x720 design space, FIT, higher internal render scale).

ThreeHost pixel ratio is min(max(dpr,1), maxPixelRatio). On a 2560-wide screen at DPR 2 the buffer would be 5120x2880 (about 59 MB colour before MSAA/depth). Add a pixel budget: ratio = min(dpr, maxPixelRatio, sqrt(3.7e6/(w*h))), never below 1. Pure helper plus tests for 1280x720@1, 2560x1440@2, 3840x2160@1. Any stage render target sized from the canvas must dispose the old target in resize(). The renderer.info.memory disposal tests must still pass. Run three-disposal-reviewer thinking: no new rAF loop, no second renderer.

## Acceptance
- [ ] `corepack pnpm gate` green; no behaviour change at 1280x720.
