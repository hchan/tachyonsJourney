---
id: T-0562
title: Every mini-game shows its mission line for the whole game
kind: feature
status: ready
chapter: all
parent: T-0466
priority: high
size: M
model: sonnet
depends: [T-0561]
files: [src/game/minigames/MiniGameScene.ts, src/game/minigames/MiniGameScene.test.ts, src/game/minigames/PlaceholderMiniGame.ts, src/game/minigames/colourpick/ColourPickGame.ts, src/game/minigames/dodge/DodgeGame.ts, src/game/minigames/platformer/PlatformerGame.ts, src/game/minigames/string/StringGame.ts]
---
## Goal
The base scene mounts one DOM line, `Mission: <spec.mission>` (marked `data-mission`), through `mountOverlay`. It is not a live region, and it stays visible until teardown. Remove the duplicate mission text from ColourPick and Placeholder. Dodge, Platformer and String say only `howToPlay`. ColourPick drops its hardcoded star-shaped sentence, which T-0561 moved into data.
## Acceptance
- [ ] A new MiniGameScene test checks there is one `[data-mission]` node after build, that it is still there after a miss, and that it is gone after shutdown. It fails on master.
- [ ] `a11y.contract.test.ts` (one live region) and `textScale.test.ts` still pass.
- [ ] `corepack pnpm gate` exits 0. Run `three-disposal-reviewer`.
## Notes / DO NOT
Read `node_modules/phaser/skills/scenes/SKILL.md` first. Never use canvas text.
