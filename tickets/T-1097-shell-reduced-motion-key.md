---
id: T-1097
title: shell.ts uses the shared reducedMotion registry key
kind: task
chapter: none
parent: T-1089
status: draft
priority: low
size: S
model: sonnet
depends: [T-1089]
files: [src/game/shell.ts]
---
## Goal
shell.ts:15 still holds its own copy of the 'reducedMotion' key. Import REDUCED_MOTION_REGISTRY_KEY from reducedMotionRead.ts (no imports, so no cycle). Acceptance: gate green.
