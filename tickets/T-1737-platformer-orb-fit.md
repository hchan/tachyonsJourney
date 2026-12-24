---
id: T-1737
title: Platformer hero orb fits its collision box; high-contrast outline is a circle
kind: code
status: ready
chapter: all
parent: none
priority: high
size: XS
model: sonnet
depends: [T-1724]
files: [src/game/minigames/platformer/PlatformerGame.ts, src/game/minigames/platformer/PlatformerGame.test.ts]
---
## Goal
Code review of T-1724 found that the hero glyph in `PlatformerGame.ts` (about lines 348-361) is drawn with radius `PLAYER_HEIGHT/2` (18 px), wider than the 24 px collision box, so the hero seems to stand on air at platform edges. The high-contrast outline is still the old 24x36 rectangle and cuts across the orb.

1. Draw the glyph with radius `PLAYER_WIDTH/2` so the orb and its acorn stay inside the collision width.
2. Draw the high-contrast outline with `strokeCircle` at the same centre and a radius just outside the glyph.
3. Set `GARRY_LOOK.blush` to `false` to match `CAST_LOOKS.garry` in `src/three/cast/castLooks.ts` (read-only here).

## Acceptance
- A test fails first and then passes: the glyph radius is at most `PLAYER_WIDTH/2`, and in high contrast the outline uses `strokeCircle` (no `strokeRect` for the player).
- A test checks Garry's glyph look has no blush.
- Gate green.

## Notes / DO NOT
- Do not edit `castGlyph.ts` (T-1725 may be changing it) or `castLooks.ts`.
- Collision maths unchanged.
