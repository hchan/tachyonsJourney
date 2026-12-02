---
id: T-0943
title: Fusion round 2 shows heavy hydrogen meeting one new hydrogen
kind: feature
status: ready
chapter: ch03
parent: none
priority: normal
size: S
model: sonnet
depends: [T-0938]
files: [src/game/actors/Hydrogen.ts, src/game/actors/Hydrogen.test.ts, src/game/minigames/fusion/FusionGame.ts, src/game/minigames/fusion/FusionGame.test.ts]
---
## Goal
After T-0938, round 2's line says Harry and Helen's heavy hydrogen grabs one more hydrogen, but the scene still shows Harry and Helen as two separate hydrogens. In round 2, show one actor as the joined pair (heavy hydrogen: for example a two-dot core or a label, with no new art file) and the other as a new hydrogen. The DOM text names it for screen readers. Any new label is a draft for the owner.
## Acceptance
- [ ] Fails first: in round 2 one actor is in the heavy-hydrogen look and round 1 is unchanged.
- [ ] Reduced motion is respected; nothing flashes. `corepack pnpm gate` exits 0. Main session runs three-disposal-reviewer and science-fact-checker.
