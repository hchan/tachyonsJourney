---
id: T-0249
title: ColourPick root can scroll on short screens
kind: bug
status: ready
chapter: none
size: XS
model: sonnet
depends: [T-0229]
files: [src/game/minigames/colourpick/ColourPickGame.ts, src/game/minigames/colourpick/ColourPickGame.test.ts]
---

## Goal
Disposal review: the root has overflow:auto with pointer-events:none, so it cannot be scrolled on a short screen (844x390). Put the scrolling on a child that takes pointer events (or give the root auto) without blocking canvas input outside the panel.

## Acceptance
- [ ] Test asserts the scrolling element has pointer-events auto. Fails today.
- [ ] Gate green.
