---
id: T-0785
title: BigBangScene reacts to a live reduced-motion change and frees its skip listener
kind: feature
status: ready
chapter: ch01
parent: none
priority: high
size: S
model: sonnet
depends: []
files: [src/game/scenes/setpieces/BigBangScene.ts, src/game/scenes/setpieces/BigBangScene.test.ts]
---
## Goal
The Big Bang is the flashiest moment, yet it only reads reduced motion when it starts. Copy WormholeScene's pattern: listen for `changedata-reducedMotion` on the registry, calling `off` before `on`. When the setting turns on, clear the flash overlay, stop particles and use `endFadeMs(true)`. Also store the bound `finish` so the skip button's click listener is removed in teardown (it is bound inline today).
## Acceptance
- [ ] New test: start not reduced, emit `changedata-reducedMotion` true, then the flash overlay alpha is 0 and later flashes stay 0; this fails before the change.
- [ ] New test: a second create without shutdown leaves one listener; after shutdown the registry has none.
- [ ] New test: the skip button's click listener is removed on teardown.
- [ ] Existing BigBangScene tests stay green. `corepack pnpm gate` exits 0.
## Notes / DO NOT
Keep the timing on scene time. A change from on to off does nothing mid-scene (Wormhole's rule). Read node_modules/phaser/skills/scenes/SKILL.md first. No player-facing text changes.
