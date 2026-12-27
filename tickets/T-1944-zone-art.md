---
id: T-1944
title: The Goldilocks games show a star, a planet and a zone
kind: feature
status: ready
chapter: all
parent: T-1933
priority: normal
size: S
model: sonnet
depends: [T-1934, T-1938, T-1941]
files: [src/game/minigames/zone/ZoneBandGame.ts, src/game/minigames/zone/ZoneBandGame.test.ts]
---

## Goal

The star is a flat orange circle and the zone is a teal box. Draw a glowing star, shaded planets (Earth in ch07) and a soft-edged zone band with clear edge marks. Used in ch05 and ch07.

## Acceptance

- [ ] Star, planet and zone are recognisable without the text; zone edges stay exact and easy to see.
- [ ] A test that fails without the change; gate green.

## Notes / DO NOT

- Follow docs/art/STYLE-BIBLE.md: soft, round, toy-like; no lens flare, grain or strobing; no large saturated red. Tachyon has one eye.
- Take before and after screenshots at 1280x720 and look at them. "Before" pictures are in `~/.scratch/gfx/before/`; `~/.scratch/gfx/shots.ts` takes the same set (copy it, do not edit it).
- DO NOT change rules, hit areas, speeds, wording, focus order or text layout. Layouts at 640x360 and the largest text must still fit.
- DO NOT add dependencies, image files or a second renderer. Everything is drawn in code.
