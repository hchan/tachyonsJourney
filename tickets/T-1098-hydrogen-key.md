---
id: T-1098
title: Hydrogen reducedMotion key and stale docstrings
kind: task
chapter: none
parent: T-1097
status: ready
priority: low
size: S
model: sonnet
depends: [T-1099]
files: [src/game/actors/Hydrogen.ts, src/game/scenes/TitleScene.ts, src/game/scenes/setpieces/BigBangScene.ts, src/game/minigames/winSparkle.ts]
---
## Goal
Hydrogen.ts still uses the literal 'changedata-reducedMotion'; build it from REDUCED_MOTION_REGISTRY_KEY. Fix stale docstrings on the TitleScene and BigBangScene re-exports and the winSparkle comment so no bare 'reducedMotion' literal is left in src outside tests and the helper. Behaviour unchanged. Acceptance: gate green.
