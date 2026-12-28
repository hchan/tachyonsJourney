---
id: T-2059
title: The Big Bang glow draws slowly in software on dense screens
kind: task
status: dropped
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

## Dropped

Measured on 2026-12-28 on an Apple M4 Pro graphics chip in headless Chrome: a steady 60 fps at 1280x720 and 1920x1080,
each at device pixel ratio 1 and 2, with a worst gap of 17 ms over the first four seconds (load about 12 to 15). Software
drawing at 1280x720 and ratio 1 gave 54 fps.

The slow case is therefore only software drawing on a dense screen, which is not worth making the glow plainer for.

Not measured: software drawing at ratio 2 again, the old scene side by side, and weaker graphics chips. File a new ticket
if a real graphics chip is found below 60 fps.
