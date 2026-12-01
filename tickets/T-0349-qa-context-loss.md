---
id: T-0349
title: "QA: lose and restore the WebGL context in a real headless browser and check memory"
kind: test
status: draft
chapter: none
parent: T-0330
size: S
model: sonnet
depends: [T-0330]
files: [tools/qa/suites/context-loss.ts, tools/qa/run.ts, src/three/ThreeHost.test.ts, docs/TESTING.md]
---
## Goal
The T-0330 review found that the Node context-loss tests use a counting fake for `renderer.info.memory`, like the other memory tests. They cannot prove real GPU memory returns to baseline, or that three's own restore listener runs before ours. Only a real browser can.
- Add a QA suite (`qa context-loss`, run by tools/qa/run.ts with `VITE_E2E=1`): enter a chapter with a 3D stage, read `renderer.info.memory` through the existing debug probe, call `WEBGL_lose_context.loseContext()`, then `restoreContext()`. Check that the scene still draws, leave the chapter, and check that memory is back at the pre-chapter value. Use DOM key events only (T-0337), never `Input.dispatchKeyEvent`.
- In ThreeHost.test.ts, add the missing case: `destroy()` while the context is lost removes both listeners from a real `EventTarget`.
- Note the suite in docs/TESTING.md.

## Acceptance
- [ ] The QA suite passes on the main checkout's headless Chrome (main session runs it; battery level c only).
- [ ] The new unit test fails when `destroy()` skips the listener removal.
- [ ] `corepack pnpm gate` passes.
