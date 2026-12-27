---
id: T-1945
title: The platform games get scenery
kind: feature
status: ready
chapter: all
parent: T-1933
priority: normal
size: S
model: sonnet
depends: [T-1938]
files: [src/game/minigames/platformer/PlatformerGame.ts, src/game/minigames/platformer/PlatformerGame.test.ts, src/game/minigames/stillArt.ts, src/game/minigames/stillArt.test.ts]
---

## Goal

Lilac bars on flat navy. Give ch03 (inside a star, Garry) and ch08 (Earth, Molly with the acorn) their own simple backgrounds and rounded, shaded platforms: glowing layers for the star; sky, hills, branches and a tree home for Molly. Use the shared cast looks.

## Acceptance

- [ ] Platform tops and edges stay exactly where the physics has them, and stand out at 3:1.
- [ ] The goal is recognisable in both games.
- [ ] A test that fails without the change; gate green.

## Notes / DO NOT

- Follow docs/art/STYLE-BIBLE.md: soft, round, toy-like; no lens flare, grain or strobing; no large saturated red. Tachyon has one eye.
- Take before and after screenshots at 1280x720 and look at them. "Before" pictures are in `~/.scratch/gfx/before/`; `~/.scratch/gfx/shots.ts` takes the same set (copy it, do not edit it).
- DO NOT change rules, hit areas, speeds, wording, focus order or text layout. Layouts at 640x360 and the largest text must still fit.
- DO NOT add dependencies, image files or a second renderer. Everything is drawn in code.
