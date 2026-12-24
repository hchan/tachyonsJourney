---
id: T-1746
title: Prop spots: only split indexed geometry
kind: code
status: ready
chapter: none
parent: none
priority: normal
size: XS
model: sonnet
depends: [T-1745]
files: [src/three/assets/propLooks.ts, src/three/assets/propLooks.test.ts]
---
## Goal
code-reviewer (review of T-1745) found that `IcosahedronGeometry` is already non-indexed. For the spots looks `rock` and `asteroid`, `toNonIndexed()` warns and returns the same object, and `buildPropLook` then disposes the geometry it goes on to use (`propLooks.ts`, the `look.pattern === 'spots'` block). The disposal test counts that self-dispose as the expected "1".

1. In `buildPropLook`, call `toNonIndexed()` and dispose the original only when `bodyGeo.getIndex() !== null`.
2. Add a comment by the `type` override: the geometry must never be serialised (`ObjectLoader` would rebuild it from the copied type with default sizes).
3. In the disposal test, expect one build-time dispose only for spots props whose shape geometry is indexed, and assert that no geometry in the final mesh was disposed during the build.

## Acceptance
- Fails first: a test builds `rock` and `asteroid`, asserts no "already non-indexed" `console.warn`, and asserts the body geometry was not disposed during the build.
- Gate green.

## Notes / DO NOT
- Change no other pattern or shape. If another file is needed, STOP.
