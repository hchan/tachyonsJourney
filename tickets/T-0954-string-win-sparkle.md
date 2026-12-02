---
id: T-0954
title: Gentle win sparkle when the ch12 String game ends
kind: feature
chapter: none
parent: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/string/StringGame.ts, src/game/minigames/string/StringGame.test.ts]
---
## Goal
The final game's win (StringGame.ts ~146-149) has no sparkle. Call winSparkle(this, x, tachyonY, reducedMotion) as PlatformerGame.ts (~139) does. Main session runs three-disposal-reviewer.
## Acceptance
- [ ] Test (fail first): a mocked winSparkle is called once on win, with reduced true when reduced motion is on.
- [ ] `corepack pnpm gate` exits 0.
