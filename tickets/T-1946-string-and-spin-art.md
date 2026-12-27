---
id: T-1946
title: Tachyon and friends appear in the string and spin games
kind: feature
status: ready
chapter: all
parent: T-1933
priority: normal
size: M
model: sonnet
depends: [T-1938, T-1941]
files: [src/game/minigames/string/StringGame.ts, src/game/minigames/string/StringGame.test.ts, src/game/minigames/spinpair/SpinPairGame.ts, src/game/minigames/spinpair/SpinPairGame.test.ts]
---

## Goal

Tachyon is a blue dot in both games, the friends on the string are grey dots, and Tera is not drawn in the spin game. Draw them with the shared cast looks.

## Acceptance

- [ ] Each friend on the string looks like the character the text names.
- [ ] In the spin game the direction of a spin is clear at a glance and not by colour alone.
- [ ] A test that fails without the change; gate green.

## Notes / DO NOT

- Follow docs/art/STYLE-BIBLE.md: soft, round, toy-like; no lens flare, grain or strobing; no large saturated red. Tachyon has one eye.
- Take before and after screenshots at 1280x720 and look at them. "Before" pictures are in `~/.scratch/gfx/before/`; `~/.scratch/gfx/shots.ts` takes the same set (copy it, do not edit it).
- DO NOT change rules, hit areas, speeds, wording, focus order or text layout. Layouts at 640x360 and the largest text must still fit.
- DO NOT add dependencies, image files or a second renderer. Everything is drawn in code.
