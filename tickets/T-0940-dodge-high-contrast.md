---
id: T-0940
title: High contrast reaches the dodge canvas
kind: feature
status: ready
chapter: ch11
parent: none
priority: normal
size: S
model: sonnet
depends: [T-0935]
files: [src/game/minigames/dodge/DodgeGame.ts, src/game/minigames/dodge/DodgeGame.test.ts]
---
## Goal
The High contrast setting only restyles DOM text through CSS. With `html[data-high-contrast="true"]` (read at create), dodge draws white outlines at least 3 px wide and fully opaque hazards. First confirm by grep that no mini-game reads the flag yet. Read `node_modules/phaser/skills/game-object-components/SKILL.md` first. Do not change contracts.ts.
## Acceptance
- [ ] Fails first: the test sets the attribute and checks the outline width and alpha; without it, the look is unchanged.
- [ ] `corepack pnpm gate` exits 0. Main session runs three-disposal-reviewer.
