---
id: T-1938
title: Drawn characters that match the 3D cast, first in the dodge games
kind: feature
status: ready
chapter: all
parent: T-1933
priority: high
size: M
model: sonnet
depends: []
files: [src/game/minigames/castGlyph.ts, src/game/minigames/castGlyph.test.ts, src/game/minigames/dodge/DodgeGame.ts, src/game/minigames/dodge/DodgeGame.test.ts]
---

## Goal

`drawCastGlyph` draws a flat circle with eyes. Give it soft shading from the upper left, a light rim, eye highlights, a smile and the accessories the 3D cast has (Harry's bow tie, Helen's veil, Molly's acorn), and export ready-made looks for every cast member using the 3D palette, so other games can use them. Existing callers keep working. Then use it in the dodge games (ch01, ch11): the player is Tachyon, not a blue dot; asteroids are shaded lumpy rocks; the "hot, glowing clumps" glow; the friend being followed looks like the character or star the text names.

## Acceptance

- [ ] Exported looks for Tachyon, Tera, Harry, Helen, Garry (violet and green), Ingrid and Molly match the palette in the 3D cast.
- [ ] In ch01 and ch11 the player, hazards and leader are recognisable without reading the text; hit areas are unchanged.
- [ ] Shapes are drawn once and moved, not redrawn every frame, unless they already were.
- [ ] Tests that fail without the change; gate green.

## Notes / DO NOT

- Follow docs/art/STYLE-BIBLE.md: soft, round, toy-like; no lens flare, grain or strobing; no large saturated red. Tachyon has one eye.
- Take before and after screenshots at 1280x720 and look at them. "Before" pictures are in `~/.scratch/gfx/before/`; `~/.scratch/gfx/shots.ts` takes the same set (copy it, do not edit it).
- DO NOT change rules, hit areas, speeds, wording, focus order or text layout. Layouts at 640x360 and the largest text must still fit.
- DO NOT add dependencies, image files or a second renderer. Everything is drawn in code.
