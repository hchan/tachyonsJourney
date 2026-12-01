---
id: T-0415
title: ThreeStage and ThreeHost teardown continue past a throwing dispose
kind: code
status: ready
chapter: none
size: M
model: sonnet
depends: []
files: [src/three/ThreeStage.ts, src/three/ThreeStage.test.ts, src/three/ThreeHost.ts, src/three/ThreeHost.test.ts]
---

## Goal

In `ThreeStage.dispose()` one throwing `dispose()` stops the loop: later resources leak and `disposed=true` blocks a retry. In `ThreeHost.destroy()` that error escapes before `renderer.dispose()` and the listener cleanup. Fix: try each resource (newest first), collect errors, finish everything, then rethrow one `AggregateError` at the end. `destroy()` always disposes the renderer and removes its listeners. Read .claude/rules/three-render.md. Do NOT run Prettier outside these files.

## Acceptance

- Tests: a stage with a throwing resource still frees all the others, newest first, then throws; host destroy still calls `renderer.dispose` and removes listeners; memory counts return to baseline.
- `corepack pnpm gate` exits 0. Main session runs three-disposal-reviewer after.
