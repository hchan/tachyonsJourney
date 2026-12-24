---
id: T-1758
title: Cast body colour reaches the shader unconverted
kind: bug
status: ready
chapter: none
parent: none
priority: high
size: XS
model: sonnet
depends: [T-1754]
files: [src/three/cast/castMaterial.ts, src/three/cast/castMaterial.test.ts]
---
## Goal
code-reviewer (review of T-1754) found that `uBody: { value: new three.Color(look.body) }` (castMaterial.ts:112) still converts the sRGB hex to linear, while the cast shader writes `gl_FragColor` without `colorspace_fragment`. Every cast body is therefore drawn darker and more saturated than its palette hex, and Garry's bowtie (now raw 0x8a4dff) no longer matches his body. Build `uBody` the same way as `uBowtie`: `new three.Color().setHex(look.body, three.LinearSRGBColorSpace)`, so the palette hex reaches the shader unchanged. Add a one-line comment saying the shader has no colour-space conversion, so palette colours are passed raw.

## Acceptance
- Fails first: a test builds Garry's material and asserts `uBody` raw `.r` ≈ 0.541, `.g` ≈ 0.302, `.b` ≈ 1.0 (toBeCloseTo, 3 places), and that it equals `uBowtie` channel for channel.
- No other uniform changes. If a snapshot or another test pins body colour values, STOP and report.
- Gate green.
