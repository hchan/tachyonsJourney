---
id: T-0454
title: Fossil Layers scene
kind: feature
status: ready
chapter: ch08
parent: T-0448
size: M
model: sonnet
priority: normal
depends: [T-0453]
files: [src/game/minigames/fossils/FossilLayersGame.ts, src/game/minigames/fossils/FossilLayersGame.test.ts]
---

## Goal

A `MiniGameScene` subclass. Pick a fossil, then a layer (DOM buttons, arrow keys plus Enter). Each card has a picture and a name; a dig with a reveal at the end.
Each scene reads `this.miniInit.reducedMotion` every time it animates, not once in `build()`. DOM controls through `mountOverlay`, font sizes through `uiFont` (no `px` font sizes), cleanup through `onTeardown`, motion by time or tweens. A wrong answer calls `missed()` and shows a kind hint.
Rules for this ticket: tests are written first and must fail before the code exists. Readable text is DOM text, not canvas text. Respect `prefers-reduced-motion` and the in-game setting (no motion when on). Every listener, timer, tween and DOM node is removed on teardown. Nobody can lose for good: no game over. Do NOT run Prettier outside these files.


## Acceptance

- [ ] tests fail first, through the harness: keyboard, pointer and win; reduced motion on and off; no leftovers after shutdown; no `px` font sizes
- [ ] a wrong placement calls `missed()` once
- [ ] `corepack pnpm gate` exits 0
- [ ] three-disposal-reviewer and code-reviewer pass
