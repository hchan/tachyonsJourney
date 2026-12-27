---
id: T-1943
title: The black hole game shows Tachyon, a smooth orbit and a black hole
kind: feature
status: ready
chapter: ch06
parent: T-1933
priority: normal
size: S
model: sonnet
depends: [T-1938, T-1941]
files: [src/game/minigames/timing/TimingRingGame.ts, src/game/minigames/timing/TimingRingGame.test.ts]
---

## Goal

Tachyon is a white dot, the orbit is a many-sided shape, and the black hole is only a purple ring. Draw Tachyon with the shared look, a truly round orbit, and a dark disc with a soft bright ring of hot gas. Keep the black hole simple and honest.

## Acceptance

- [ ] The orbit has no visible corners at 1280x720.
- [ ] The timing target is as easy to see as before, and not by colour alone.
- [ ] A test that fails without the change; gate green.

## Notes / DO NOT

- Follow docs/art/STYLE-BIBLE.md: soft, round, toy-like; no lens flare, grain or strobing; no large saturated red. Tachyon has one eye.
- Take before and after screenshots at 1280x720 and look at them. "Before" pictures are in `~/.scratch/gfx/before/`; `~/.scratch/gfx/shots.ts` takes the same set (copy it, do not edit it).
- DO NOT change rules, hit areas, speeds, wording, focus order or text layout. Layouts at 640x360 and the largest text must still fit.
- DO NOT add dependencies, image files or a second renderer. Everything is drawn in code.
