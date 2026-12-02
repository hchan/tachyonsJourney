---
id: T-0938
title: Fusion asks for two joins, the second with a narrower window
kind: feature
status: ready
chapter: ch03
parent: none
priority: normal
size: M
model: sonnet
depends: []
files: [src/core/fusion.ts, src/core/fusion.test.ts, src/game/minigames/fusion/FusionGame.ts, src/game/minigames/fusion/FusionGame.test.ts]
---
## Goal
At the moment one fuse wins. Make it `joins: 0..2`; after the first join, the window shrinks to 75% (never below the gentle floor). The existing line "A few more joins..." becomes the line between rounds.
## Acceptance
- [ ] Fails first: the first fuse sets status `aiming` with `joins: 1` and a smaller window; the second fuse is `won`.
- [ ] A miss in round 2 keeps `joins: 1`.
- [ ] `corepack pnpm gate` exits 0. Main session runs three-disposal-reviewer.
