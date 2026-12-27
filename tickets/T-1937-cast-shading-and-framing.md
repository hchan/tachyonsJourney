---
id: T-1937
title: Rounder 3D characters, clear of the dialogue box
kind: feature
status: ready
chapter: all
parent: T-1933
priority: high
size: M
model: sonnet
depends: []
files: [src/three/cast/castMaterial.ts, src/three/cast/castMaterial.test.ts, src/three/cast/CastOrb.ts, src/three/cast/CastOrb.test.ts, src/three/cast/castLooks.ts, src/three/cast/castLooks.test.ts, src/three/stages/ChapterStage.ts, src/three/stages/ChapterStage.test.ts]
---

## Goal

The dialogue box covers the characters' mouths and sometimes their eyes, and the spheres show corners at the edge. Raise and enlarge the cast in `ChapterStage.ts` so whole faces and accessories sit above a normal-size dialogue box at 1280x720, and move the props so nothing overlaps. Give the sphere more segments, a softer shade step, a cool rim, small eye highlights and a clearer mouth.

## Acceptance

- [ ] At 1280x720 with normal text, every face and accessory in all 12 chapters is clear of a two-line dialogue box, with one to five characters on stage, and no character or prop is cut off or overlapping.
- [ ] The lit side is still exactly the palette colour. Tachyon still has one eye.
- [ ] Speaking highlight, blink and reduced motion work as before; memory tests green.
- [ ] Tests that fail without the change (framing, segments); gate green.

## Notes / DO NOT

- Follow docs/art/STYLE-BIBLE.md: soft, round, toy-like; no lens flare, grain or strobing; no large saturated red. Tachyon has one eye.
- Take before and after screenshots at 1280x720 and look at them. "Before" pictures are in `~/.scratch/gfx/before/`; `~/.scratch/gfx/shots.ts` takes the same set (copy it, do not edit it).
- DO NOT change rules, hit areas, speeds, wording, focus order or text layout. Layouts at 640x360 and the largest text must still fit.
- DO NOT add dependencies, image files or a second renderer. Everything is drawn in code.
