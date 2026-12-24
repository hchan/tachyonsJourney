---
id: T-1754
title: Bowtie colour reaches the shader unconverted
kind: bug
status: ready
chapter: none
parent: none
priority: high
size: XS
model: sonnet
depends: [T-1748]
files: [src/three/cast/castMaterial.ts, src/three/cast/castMaterial.test.ts]
---
## Goal
code-reviewer (review of T-1748) found that `new three.Color(BOWTIE_COLOUR)` converts the sRGB hex to linear (0.254, 0.074, 1.0) under three's colour management, but the cast shader writes `gl_FragColor` without `colorspace_fragment`, so the bowtie now renders darker and more saturated than the old literal (0.541, 0.302, 1.0). Restore the old on-screen colour: build the uniform with `new three.Color().setHex(BOWTIE_COLOUR, three.LinearSRGBColorSpace)` (or equivalent) so the raw values reach the shader unchanged. Make the comment near `BOWTIE_COLOUR` say plainly that it is tied to Garry's body colour.

## Acceptance
- Fails first: the test asserts the raw uniform values `.r` ≈ 0.541, `.g` ≈ 0.302, `.b` ≈ 1.0 (toBeCloseTo, 3 places), not `getHex()`.
- Do not change `uBody` or any other uniform.
- Gate green.
