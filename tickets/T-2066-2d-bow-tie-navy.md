---
id: T-2066
title: Draw Harry's bow tie dark blue and white in the mini-games too
kind: bug
status: ready
chapter: ch02
parent: none
priority: low
size: S
model: sonnet
depends: [T-2053]
files: [src/game/minigames/castGlyph.ts, src/game/minigames/castGlyph.test.ts, src/three/cast/castMaterial.ts]
---
## Goal
T-2053 made Harry's bow tie dark blue `#2B3A67` with a white edge in the 3D scenes (`BOWTIE_NAVY` in `castMaterial.ts`). The 2D glyph in the mini-games still draws it violet (`CAST_LOOKS.garry.body`), so Harry's tie changes colour between the story and the game. Draw the 2D tie the same way.

## Acceptance
- [ ] `drawBowtie` uses `BOWTIE_NAVY` with a white edge, and a test fails without the change
- [ ] `BOWTIE_COLOUR` is removed from `castMaterial.ts`
- [ ] the tie still reads against Harry's pale blue body in a picture of the mini-game, also with high contrast on

## Notes / DO NOT
- T-2053 could not do this: `castGlyph.ts` was outside its files and its test pins `BOWTIE_COLOUR`.
- Check the `CAST.md` line that says the 2D glyph draws the tie violet.
