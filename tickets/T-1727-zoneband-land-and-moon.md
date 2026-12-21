---
id: T-1727
title: ZoneBand push mode draws land patches and a moon
kind: feature
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/zone/ZoneBandGame.ts, src/game/minigames/zone/ZoneBandGame.test.ts]
---
## Goal
In push mode the planet being pushed is a plain disc. Draw two or three darker land patches on it and a small grey moon beside it, so it reads as an Earth-like world. Positions are fixed offsets from the planet (no per-frame increments), so they move with it.

## Acceptance
- [ ] Fails first: a test in push mode asserts land patches and a moon are drawn (extra fillCircle calls with the land and moon colours) and that they follow the planet's position.
- [ ] Other modes unchanged; reduced motion unchanged. Gate: pc-secrets, test, typecheck, lint, depcruise.

## Notes / DO NOT
- Read `node_modules/phaser/skills/graphics-and-shapes/SKILL.md`. No textures.
