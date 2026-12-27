---
id: T-1958
title: Small galaxies and rainbow strips in the redshift game
kind: feature
status: ready
chapter: all
parent: T-1933
priority: normal
size: S
model: sonnet
depends: [T-1941]
files: [src/game/minigames/redshift/RedshiftGame.ts, src/game/minigames/redshift/RedshiftGame.test.ts]
---

## Goal

The cards are grey boxes with grey strips, although the text says each strip runs from violet to red. Draw a small galaxy on each card and colour the strips from violet to red, with the marker line still clearly visible at the same place. Do not let the galaxy picture hint at the distance.

## Acceptance

- [ ] Before and after pictures at 1280x720, opened and judged; also 640x360 and the largest text, where everything still fits.
- [ ] A test that fails without the change; everything created is removed on shutdown; gate green.

## Notes / DO NOT

- Follow docs/art/STYLE-BIBLE.md: soft, round, toy-like; no strobing, no large saturated red. Colour never carries meaning alone: keep every shape, letter, number and label.
- Use the shared sky from T-1941 and the shared button look (T-1934). Draw cast members with `drawCastGlyph`.
- "Before" pictures are in `~/.scratch/gfx/before/`; copy `~/.scratch/gfx/shots.ts`, do not edit it.
- DO NOT change rules, answers, hit areas, wording, focus order or text layout. Decoration is hidden from screen readers.
- DO NOT add dependencies or image files. Everything is drawn in code.
