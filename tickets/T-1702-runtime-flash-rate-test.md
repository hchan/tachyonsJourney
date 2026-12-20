---
id: T-1702
title: Runtime flash-rate test for every 3D stage
kind: test
status: ready
chapter: none
parent: none
priority: high
size: S
model: sonnet
depends: []
files: [src/three/stages/allStages.flashRate.test.ts]
---
## Goal
The safety rule is at most 3 flashes per second, with no large saturated red flash. Add a test that reuses the stage factories from `src/three/stages/allStages.contract.test.ts` (import or copy the list; do not edit that file), steps each stage for 10 s at 60 fps of fake time, and measures mean relative luminance of the stage's output each frame (from the stage's light and material colours or a tiny offscreen render, whichever the contract test's fakes allow). Count a flash as a rise and fall of at least 10 % relative luminance (WCAG-style). Assert at most 3 per any 1 s window, in full motion and reduced motion.

## Acceptance
- [ ] Fails first: a test-local strobe stage that flips brightness 6 times a second fails the check.
- [ ] Every real stage passes, or the failing stage is reported as a follow-up (do not change stage code here).
- [ ] `corepack pnpm test`, typecheck, lint and depcruise pass.

## Notes / DO NOT
- One new file only. Headless; no real WebGL needed.
