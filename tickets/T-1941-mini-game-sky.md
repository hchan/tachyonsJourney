---
id: T-1941
title: A soft starry sky behind the mini-games
kind: feature
status: ready
chapter: all
parent: T-1933
priority: high
size: M
model: sonnet
depends: [T-1938]
files: [src/game/minigames/MiniGameScene.ts, src/game/minigames/MiniGameScene.test.ts, src/game/minigames/miniGameSky.ts, src/game/minigames/miniGameSky.test.ts]
---

## Goal

Most mini-games play on empty black. Add a shared drawn sky behind each one: a deep navy gradient from `#0B0E2A` with a few dim, varied, still stars. Games that paint their own background or have a 3D scene behind them (the ch12 string game, the platformer) opt out.

## Acceptance

- [ ] Text and game pieces keep their contrast; stars are dim enough not to look like game pieces.
- [ ] The sky is drawn once and removed on shutdown, checked across two restarts.
- [ ] Tests that fail without the change; gate green.

## Notes / DO NOT

- Follow docs/art/STYLE-BIBLE.md: soft, round, toy-like; no lens flare, grain or strobing; no large saturated red. Tachyon has one eye.
- Take before and after screenshots at 1280x720 and look at them. "Before" pictures are in `~/.scratch/gfx/before/`; `~/.scratch/gfx/shots.ts` takes the same set (copy it, do not edit it).
- DO NOT change rules, hit areas, speeds, wording, focus order or text layout. Layouts at 640x360 and the largest text must still fit.
- DO NOT add dependencies, image files or a second renderer. Everything is drawn in code.
