---
id: T-1939
title: Smooth, recognisable story props
kind: feature
status: ready
chapter: all
parent: T-1933
priority: normal
size: S
model: sonnet
depends: []
files: [src/three/assets/propLooks.ts, src/three/assets/propLooks.test.ts]
---

## Goal

Props show flat facets, and spots are random triangles. Use smooth shading on round shapes, more segments, and simple shapes a child would recognise: an acorn with a cap, a tree with a trunk and round crown, a planet with soft bands, a black hole with a bright ring, a blackboard with a frame, lumpy rocks.

## Acceptance

- [ ] Every id in PROP_LOOKS is recognisable at 1280x720, checked by screenshot.
- [ ] Every resource is disposed by the ArtSlot; memory tests green; a test that fails without the change; gate green.

## Notes / DO NOT

- Follow docs/art/STYLE-BIBLE.md: soft, round, toy-like; no lens flare, grain or strobing; no large saturated red. Tachyon has one eye.
- Take before and after screenshots at 1280x720 and look at them. "Before" pictures are in `~/.scratch/gfx/before/`; `~/.scratch/gfx/shots.ts` takes the same set (copy it, do not edit it).
- DO NOT change rules, hit areas, speeds, wording, focus order or text layout. Layouts at 640x360 and the largest text must still fit.
- DO NOT add dependencies, image files or a second renderer. Everything is drawn in code.
