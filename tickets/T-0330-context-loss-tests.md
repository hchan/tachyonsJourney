---
id: T-0330
title: Context-loss tests against a real canvas and the memory baseline
kind: test
status: ready
chapter: none
parent: T-0066
size: S
model: sonnet
depends: [T-0066]
files: [src/three/ThreeHost.ts, src/three/ThreeHost.test.ts]
---
## Goal
Review findings on T-0066. `CanvasLike.addEventListener`/`removeEventListener` are optional and called with `?.`, so a canvas without them silently has no loss handling: make them required (update fakes) or add one test against a jsdom `HTMLCanvasElement`. Add a cycle test: mount a stage, lose, restore, unmount, and check `renderer.info.memory` is back at baseline; and a stage disposed while the context is lost also leaves the counters at baseline. Add a comment at the restore handler that it relies on three's own restore listener (registered in the WebGLRenderer constructor) running first.

## Acceptance
- [ ] The new tests pass, and fail when the loss listener is not registered.
- [ ] `corepack pnpm gate` passes.
