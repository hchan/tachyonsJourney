---
id: T-0524
title: Star-system backdrop for the 3D stage
kind: feature
status: ready
chapter: none
size: S
model: sonnet
priority: normal
parent: T-0466
depends: []
files: [src/three/stages/backdrops.ts, src/three/stages/backdrops.test.ts]
---
## Goal
Add `star-system` to `BACKDROP_IDS`: one star with a few ring-shaped orbit bands, built in code. Motion uses time, not per-frame steps, and it is still when reduced motion is on.
## Acceptance
- [ ] The existing free-all and disposal tests cover `star-system`, and so does a new test that it has more than one child.
- [ ] `three-disposal-reviewer` passes.
