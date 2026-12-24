---
id: T-1783
title: Cast colour tests catch a washed-out body
kind: test
status: ready
chapter: none
parent: none
priority: low
size: S
model: sonnet
depends: []
files: [src/three/cast/castMaterial.ts, src/three/cast/castMaterial.test.ts]
---
## Goal
Review of T-1762: the tests ban two old strings, and the clipping test redoes the mix in JS. A later `col += uBody * 0.2;` would wash out pale bodies with every test green.

- Check every write to `col` before the eye code against the short list of known ones.
- Correct the comment near `castMaterial.ts:15`: only the body mix never clips; the rim light can pass 1.0 at the very edge. No shader change.

## Acceptance
- Fails first: adding `col += uBody * 0.2;` to the shader by hand turns the test red (then remove it).
- Gate green, including build.
