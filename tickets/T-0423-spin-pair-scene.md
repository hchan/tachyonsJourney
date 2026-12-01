---
id: T-0423
title: SpinPairGame scene and wiring
kind: feature
status: ready
chapter: ch01
size: M
model: sonnet
depends: [T-0421, T-0422]
files: [src/game/minigames/spinpair/SpinPairGame.ts, src/game/minigames/spinpair/SpinPairGame.test.ts, src/game/scenes/keys.ts, src/game/scenes/lazyScenes.ts, src/game/scenes/minigameMap.ts, src/game/minigames/textScale.test.ts, docs/MINIGAMES.md]
---

## Goal

A `MiniGameScene` for mini-game id `ch01.spin`, family `spin-pair`, using `src/core/spinPair.ts`. Read the Phaser 4 skills first: node_modules/phaser/skills/ input-keyboard-mouse-touch, time-and-timers, tweens, scenes.

- Her spin plays back with `time.delayedCall` (no per-frame counting); each move shows an arrow glyph and a position (never colour alone), plus a DOM line like "Move 3 of 7: UP".
- The player answers with arrow keys or four DOM buttons (at least 44 px, `aria-label` "Spin up" etc.).
- After round 1, show `spec.tip` (a FactCard with its tag) as DOM text with a "Got it" button before round 2. Mirror wording: "yours is found DOWN", never "you answer her".
- Reads `miniInit.difficulty` in `resetAttempt()` (Try it easier) and `reducedMotion` (no spin tween, only a highlight). Flashes at most 3 per second. `uiFont` for text. Every listener, timer, tween and DOM node removed on teardown.
- Map `ch01.spin` in minigameMap and lazyScenes.

Do NOT run Prettier outside these files. No dependency changes. Run `corepack pnpm gate`. Then three-disposal-reviewer runs.

## Acceptance

- Scene tests: wrong move gives one free replay, keyboard and buttons match, no tween with reduced motion, three rounds call `win()`, tip shows once between rounds 1 and 2.
- Gate exits 0.
