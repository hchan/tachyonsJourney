---
id: T-0066
title: ThreeHost handles WebGL context loss and restore
kind: task
status: draft
chapter: none
parent: none
size: S
model: sonnet
depends: [T-0245]
files: [src/three/ThreeHost.ts, src/three/ThreeHost.test.ts, docs/THREE-BRIDGE.md]
---
## Goal
ThreeHost listens for `webglcontextlost` / `webglcontextrestored` on the back canvas: pause and hide on loss, rebuild or fall back to 2D on restore, remove the listeners in `destroy()`. Found while writing docs/THREE-BRIDGE.md (T-0037), which marks this (planned).

## Acceptance
- [ ] Tests fake a lost and restored context; nothing renders while lost; listeners removed on destroy.
- [ ] docs/THREE-BRIDGE.md "Context loss" updated; three-disposal-reviewer clean.

## Plan notes (2026-11-30, supersedes conflicting text above)
On webglcontextlost: preventDefault, stop the render loop, hide the back canvas; on restore show it and render again; remove both listeners in destroy(). Acceptance: fake-canvas test shows no render while lost and both listeners removed after destroy; three-disposal-reviewer clean.
