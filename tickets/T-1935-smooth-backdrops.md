---
id: T-1935
title: Smooth, richer space backdrops in the story scenes
kind: feature
status: ready
chapter: all
parent: T-1933
priority: high
size: S
model: sonnet
depends: []
files: [src/three/stages/backdrops.ts, src/three/stages/backdrops.test.ts]
---

## Goal

Galaxies are blocky pixels with a square core, glows show bands, the stars are few and all alike, and the backdrop planet is unlit. Use linear filtering (and mipmaps where they help) for the generated textures; draw galaxies with smooth arms and a round soft core; give stars varied size, brightness and gentle tints; dither or smooth the glows; light the planet from the upper left with a soft shade step; make the star system and wormhole rings softer. Keep the `planetPixels` import as it is: another ticket (T-1936) is improving that function.

## Acceptance

- [ ] No visible pixel blocks, square cores or colour bands in any of the ten backdrops at 1280x720, checked by screenshot.
- [ ] Characters still stand out at 3:1 against every backdrop.
- [ ] Texture sizes stay within MAX_BACKDROP_TEXTURE; every new texture, geometry and material is disposed; the memory tests stay green.
- [ ] Tests that fail without the change (filtering, star variety); gate green.

## Notes / DO NOT

- Follow docs/art/STYLE-BIBLE.md: soft, round, toy-like; no lens flare, grain or strobing; no large saturated red. Tachyon has one eye.
- Take before and after screenshots at 1280x720 and look at them. "Before" pictures are in `~/.scratch/gfx/before/`; `~/.scratch/gfx/shots.ts` takes the same set (copy it, do not edit it).
- DO NOT change rules, hit areas, speeds, wording, focus order or text layout. Layouts at 640x360 and the largest text must still fit.
- DO NOT add dependencies, image files or a second renderer. Everything is drawn in code.
