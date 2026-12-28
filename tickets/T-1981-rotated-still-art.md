---
id: T-1981
title: Check that turned still pictures are drawn whole
kind: spike
status: ready
chapter: all
parent: T-1933
priority: low
size: S
model: sonnet
depends: []
files: [src/game/minigames/stillArt.ts, src/game/minigames/zone/ZoneBandGame.ts]
---

## Goal

While building T-1947, small baked pictures (`stillArt`) that were turned with `setRotation` showed with parts cut off under headless software WebGL. The ratio mixer now paints its arrows already turned. The zone game still turns its star glow (`ZoneBandGame.placeArt`). Find out whether this also happens there and on a real GPU, and fix it if it does.

## Acceptance

- [ ] Screenshots of a turned still picture at several angles, in software drawing and on a real GPU, with a short note of what was seen.
- [ ] If parts are cut off: a fix, with a test that fails without it.

## Notes / DO NOT

- Not yet checked on a real GPU, and the zone glow itself has not been looked at for this.
