---
id: T-1460
title: THREE-BRIDGE.md says how a throwing 3D stage is dropped
kind: docs
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [docs/THREE-BRIDGE.md]
---
## Goal
The Loop section (docs/THREE-BRIDGE.md ~l.79) does not say what happens when `stage.update` or render throws. Since T-1454 (`src/three/ThreeHost.ts` onStep, ~l.381-391) the host catches it once, unmounts and disposes the stage, and hides the back canvas, with nothing shown to the player; if unmount also throws it clears the stage and hides the canvas anyway. Add this to the Loop section, add `src/three/ThreeHost.stepError.test.ts` to the Tests paragraph (~l.122), and refresh the dated status line. Read the code and test before writing; describe only what exists.
