---
id: T-1942
title: Harry and Helen look like themselves in the fusion game
kind: feature
status: ready
chapter: ch02
parent: T-1933
priority: normal
size: S
model: sonnet
depends: [T-1938, T-1941]
files: [src/game/minigames/fusion/FusionGame.ts, src/game/minigames/fusion/FusionGame.test.ts]
---

## Goal

The fusion game draws Harry and Helen as red balls with blue electrons. Draw them with the shared cast looks inside a glowing star core, and make the moment of fusion a soft bloom.

## Acceptance

- [ ] Harry and Helen match the story scenes and differ by accessory.
- [ ] The bloom fades in and out, with no flash; reduced motion gets a still version.
- [ ] A test that fails without the change; gate green.

## Notes / DO NOT

- Follow docs/art/STYLE-BIBLE.md: soft, round, toy-like; no lens flare, grain or strobing; no large saturated red. Tachyon has one eye.
- Take before and after screenshots at 1280x720 and look at them. "Before" pictures are in `~/.scratch/gfx/before/`; `~/.scratch/gfx/shots.ts` takes the same set (copy it, do not edit it).
- DO NOT change rules, hit areas, speeds, wording, focus order or text layout. Layouts at 640x360 and the largest text must still fit.
- DO NOT add dependencies, image files or a second renderer. Everything is drawn in code.
