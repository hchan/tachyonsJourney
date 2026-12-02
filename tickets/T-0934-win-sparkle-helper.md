---
id: T-0934
title: Gentle win sparkle helper, used by colour pick and platformer
kind: feature
status: ready
chapter: none
parent: none
priority: high
size: M
model: sonnet
depends: [T-0920]
files: [src/game/minigames/winSparkle.ts, src/game/minigames/winSparkle.test.ts, src/game/minigames/colourpick/ColourPickGame.ts, src/game/minigames/colourpick/ColourPickGame.test.ts, src/game/minigames/platformer/PlatformerGame.ts, src/game/minigames/platformer/PlatformerGame.test.ts]
---
## Goal
Colour pick and platformer wins are text only. Add `winSparkle(scene, x, y, reduced)`. It uses `particleTexture.ts` and particles that drift outward, then fade out over 1 s or less, with no flashing and no red. With reduced motion it is one soft fade-in and fade-out with no movement. It is removed on scene shutdown. Before coding, read `node_modules/phaser/skills/particles/SKILL.md` and `tweens/SKILL.md`.
## Acceptance
- [ ] Fails first: `winSparkle.test.ts` checks that reduced motion makes 1 object with no position tween, that normal mode makes 14 or fewer, and that a destroy on shutdown leaves no live tweens or timers.
- [ ] Both games' tests check that a win calls `winSparkle`.
- [ ] `reducedMotion.contract` and `photosensitivity` tests stay green.
- [ ] `corepack pnpm gate` exits 0. Main session runs three-disposal-reviewer.
## Notes / DO NOT
Do not edit MiniGameScene.ts or docs/MINIGAMES.md.
