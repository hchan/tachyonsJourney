---
id: T-0425
title: Procedural 3D cast orbs (one mesh, one shader each)
kind: feature
status: ready
chapter: all
size: M
model: sonnet
depends: []
files: [src/three/cast/castLooks.ts, src/three/cast/castLooks.test.ts, src/three/cast/castMaterial.ts, src/three/cast/castMaterial.test.ts, src/three/cast/CastOrb.ts, src/three/cast/CastOrb.test.ts]
---

## Goal

The owner wants 3D models. The style bible (docs/art/STYLE-BIBLE.md) says the particle cast are glowing orbs with faces on procedural bodies. Build them in code, no asset files.

- Ids `tachyon`, `tera`, `harry`, `helen`, `garry`, `garry-green` (no Ingrid: chapter 10 is not approved). Colours from the style bible as the starting palette (Tachyon `#F4F32D` with one eye, Tera `#E58AC8`).
- One shared low-poly sphere geometry (about 600 triangles); one `ShaderMaterial` per member doing glow, rim light and the face drawn by maths (eyes, smile; Tachyon one eye). One draw call per character, no texture.
- Idle bob and blink are pure functions of time with a reduced-motion factor; blinks under 3 per second.
- `CastOrb` owns its material and disposes it; the shared geometry is ref-counted and disposed with the last user. Read .claude/rules/three-render.md.

Do NOT run Prettier outside these files. No dependency changes. Run `corepack pnpm gate`. Then three-disposal-reviewer runs.

## Acceptance

- Every member is exactly one mesh; live geometry/material count is 0 after dispose; bob and blink tests; new tests fail first. Gate exits 0.
