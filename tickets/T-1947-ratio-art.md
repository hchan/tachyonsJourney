---
id: T-1947
title: The ratio games show a better mixing bowl, clear of the text
kind: feature
status: ready
chapter: ch09
parent: T-1933
priority: normal
size: S
model: sonnet
depends: [T-1938, T-1941]
files: [src/game/minigames/ratio/RatioMixerGame.ts, src/game/minigames/ratio/RatioMixerGame.test.ts]
---

## Goal

The instructions run over a flat orange circle at 1280x720, and the mood face is a plain outline. Draw a soft round model universe whose pull and push are easy to see, a friendlier face, and keep the text off it.

## Acceptance

- [ ] At 1280x720 and normal text, no text overlaps the drawing.
- [ ] Balanced, too much pull and too much push look different without relying on colour.
- [ ] A test that fails without the change; gate green.

## Notes / DO NOT

- Follow docs/art/STYLE-BIBLE.md: soft, round, toy-like; no lens flare, grain or strobing; no large saturated red. Tachyon has one eye.
- Take before and after screenshots at 1280x720 and look at them. "Before" pictures are in `~/.scratch/gfx/before/`; `~/.scratch/gfx/shots.ts` takes the same set (copy it, do not edit it).
- DO NOT change rules, hit areas, speeds, wording, focus order or text layout. Layouts at 640x360 and the largest text must still fit.
- DO NOT add dependencies, image files or a second renderer. Everything is drawn in code.
