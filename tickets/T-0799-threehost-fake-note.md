---
id: T-0799
title: Note why ThreeHost.test.ts keeps its own recording fake
kind: docs
status: ready
chapter: none
parent: none
priority: low
size: XS
model: sonnet
depends: []
files: [src/three/testing/memoryRenderer.ts]
---
## Goal
ThreeHost.test.ts uses a RecordingRenderer (canvas listeners, context loss, sizes) and a resizable TestView that the shared memory fake does not model. Add a doc-comment line in memoryRenderer.ts saying that test keeps its own fake on purpose.
## Acceptance
- [ ] `grep -c "ThreeHost.test.ts" src/three/testing/memoryRenderer.ts` prints at least 1 (0 today). `corepack pnpm gate` exits 0.
## Notes / DO NOT
Comment only. Keep the existing list of what the fake does not model.
