---
id: T-0935
title: Dodge win shows the gentle sparkle
kind: feature
status: ready
chapter: ch11
parent: none
priority: normal
size: S
model: sonnet
depends: [T-0934]
files: [src/game/minigames/dodge/DodgeGame.ts, src/game/minigames/dodge/DodgeGame.test.ts]
---
## Goal
When the dodge game is won, call `winSparkle` (from T-0934) at the player's position, passing reduced motion through.
## Acceptance
- [ ] Fails first: a DodgeGame test checks that a win calls winSparkle with `reducedMotion` passed through.
- [ ] `corepack pnpm gate` exits 0. Main session runs three-disposal-reviewer.
