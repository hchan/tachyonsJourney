---
id: T-0432
title: String: live reduced motion and a non-colour bead cue
kind: feature
status: ready
chapter: ch12
size: S
model: sonnet
depends: [T-0429]
files: [src/game/minigames/string/StringGame.ts, src/game/minigames/string/StringGame.test.ts, src/game/minigames/string/beads.ts]
---

## Goal

A reached bead differs only by yellow vs grey (StringGame.ts about line 125). Add a shape or ring change and a DOM count like "3 of 5". Override `onReducedMotionChange`. Tests: count text and live toggle.

Do NOT run Prettier outside these files. No dependency changes. Run `corepack pnpm gate`.

## Acceptance

- New tests fail first, then pass. Gate exits 0.
