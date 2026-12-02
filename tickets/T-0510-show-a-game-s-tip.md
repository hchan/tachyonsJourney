---
id: T-0510
title: Show a game's tip in the attempt panel
kind: feature
status: ready
chapter: all
parent: T-0466
priority: high
size: S
model: sonnet
depends: []
files: [src/game/minigames/attemptPanel.ts, src/game/minigames/attemptPanel.test.ts, src/game/minigames/a11y.contract.test.ts]
---
## Goal
`MiniGameSpec.tip` is only shown by SpinPairGame. Show any spec's tip as DOM text in the attempt panel, next to the hint, with its tag label (`tagLabel` from FactCardView).
## Acceptance
- [ ] A test fails without the change: a spec with `tip` shows its title, body and tag label when the hint shows. A spec without one adds no node.
- [ ] The a11y contract still passes, with one live region. Teardown removes the tip node.
## Notes / DO NOT
DOM text only, no motion. Read `node_modules/phaser/skills/scenes/SKILL.md` first. Leave SpinPairGame alone (T-0517).
