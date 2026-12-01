---
id: T-0410
title: Gentle tuning for the String game (ch12)
kind: code
status: ready
chapter: none
size: S
model: sonnet
depends: []
files: [src/core/stringPath.ts, src/core/stringPath.test.ts, src/game/minigames/string/StringGame.ts, src/game/minigames/string/StringGame.test.ts]
---

## Goal

StringGame is the only mini-game without a `'gentle'` tuning. Add one (for example wider tolerance or fewer beads), following how the other games define gentle vs normal, and read `init.difficulty` in the scene. Motion stays time-based. Do NOT run Prettier outside these files.

## Acceptance

- A core test shows gentle is easier than normal; a scene test shows `init.difficulty` is read.
- `corepack pnpm gate` exits 0.
