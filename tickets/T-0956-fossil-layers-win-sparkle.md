---
id: T-0956
title: Gentle win sparkle on Fossil layers
kind: feature
chapter: none
parent: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/minigames/fossils/FossilLayersGame.ts, src/game/minigames/fossils/FossilLayersGame.test.ts, src/game/minigames/reducedMotion.contract.test.ts]
---
## Goal
The bonus game's win (FossilLayersGame.ts ~48) has no sparkle. Use the winSparkle helper as PlatformerGame.ts does, with reduced motion. Do not edit src/core/fossilLayers.ts (T-0911 in flight). Main session runs three-disposal-reviewer.
## Acceptance
- [ ] Test (fail first): a mocked winSparkle is called once on win, with reduced true when reduced motion is on.
- [ ] `corepack pnpm gate` exits 0.
