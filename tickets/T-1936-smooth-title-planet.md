---
id: T-1936
title: A smooth title planet with air, clouds and stars
kind: feature
status: ready
chapter: none
parent: T-1933
priority: high
size: S
model: sonnet
depends: []
files: [src/three/stages/PlanetStage.ts, src/three/stages/PlanetStage.test.ts]
---

## Goal

The title planet has stair-stepped coastlines on pure black with no stars. Make the coastlines smooth (finer noise, soft thresholds, linear filtering), add a thin soft air glow at the rim, slow light clouds, a gentle shade step lit from the upper left, and a varied star field behind. `planetPixels(seed, width, height)` keeps its signature and return type, because `backdrops.ts` imports it.

## Acceptance

- [ ] No visible blocks or steps on the planet at 1280x720, checked by screenshot.
- [ ] Title text and buttons over the planet stay readable.
- [ ] Reduced motion slows the clouds as it does the planet; motion uses time.
- [ ] Everything new is disposed; memory tests green; a test that fails without the change; gate green.

## Notes / DO NOT

- Follow docs/art/STYLE-BIBLE.md: soft, round, toy-like; no lens flare, grain or strobing; no large saturated red. Tachyon has one eye.
- Take before and after screenshots at 1280x720 and look at them. "Before" pictures are in `~/.scratch/gfx/before/`; `~/.scratch/gfx/shots.ts` takes the same set (copy it, do not edit it).
- DO NOT change rules, hit areas, speeds, wording, focus order or text layout. Layouts at 640x360 and the largest text must still fit.
- DO NOT add dependencies, image files or a second renderer. Everything is drawn in code.
