---
id: T-0971
title: Ratio mixer - gentle win sparkle
kind: feature
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: [T-0962]
files: [src/game/minigames/ratio/RatioMixerGame.ts, src/game/minigames/ratio/RatioMixerGame.test.ts]
---
## Goal
Show `winSparkle` once at the mini-universe centre before `win()` (~163), only when the final round is won. Earlier round wins get no sparkle.
## Acceptance
- [ ] Tests (fail first): winning the last round makes one sparkle; winning round 1 or a wrong mix makes none; reduced motion makes 1 spark.
- [ ] `corepack pnpm gate` exits 0. Main session runs three-disposal-reviewer.
## Notes / DO NOT
Build only after T-0962 lands (same files).
