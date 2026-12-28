---
id: T-2059
title: The Big Bang glow draws slowly in software on dense screens
kind: task
status: draft
chapter: ch01
parent: T-1933
priority: low
size: S
model: sonnet
depends: []
files: [src/game/scenes/setpieces/BigBangScene.ts, src/game/scenes/setpieces/BigBangScene.test.ts]
---

## Goal

The young universe from T-2043 is several see-through layers. In headless software drawing at 1280x720 it measured
47.8 to 51.5 fps at device pixel ratio 1 (old scene 57 to 60, load 18 to 22), but 11.7 to 15.1 fps at device pixel
ratio 2 (old scene 24.8 to 34.4, load 15 to 22). A real graphics chip has not been measured.

## Acceptance

- [ ] Frame rate measured on a real graphics chip and in software drawing at device pixel ratio 1 and 2, old and new back
      to back, giving the load.
- [ ] If a real graphics chip is below 60 fps, or the software figure at ratio 2 is to be raised, the layers are made
      cheaper without losing the glow, the spreading clumps or the caption contrast.

## Notes / DO NOT

- The sky mottle and the clumps cost the most; the caption shade costs nothing measurable.
