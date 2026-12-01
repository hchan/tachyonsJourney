---
id: T-0086
title: ch12 follow-the-string v0 (2D, never fails)
kind: feature
status: draft
chapter: ch12
parent: T-0046
size: S
model: sonnet
depends: [T-0080, T-0081]
files: [src/game/minigames/string/StringGame.ts, src/game/minigames/string/beads.ts, src/game/minigames/string/beads.test.ts, src/game/minigames/string/entry.ts]
---
## Goal
A playable ch12 without three.js, so the 1-12 path ends on a real game. Tachyon glides along a glowing string drawn with Phaser graphics; the player steers up and down to stay near it. One memory bead per earlier chapter (from the registry, skipping `placeholder` chapters) shows that chapter's title as DOM text when reached. Drifting off the string only slows Tachyon down; the game cannot fail and always reaches the end, then calls `win()`. Wire `'ch12.game'` -> `SceneKey.StringPath` in `string/entry.ts`.

## Acceptance
- [ ] `beads.test.ts`: beads come from the registry in order, exclude `ch10` while it is a placeholder and exclude `ch12` itself. Fails before the change.
- [ ] Reaching the end always wins; there is no miss path (the attempt panel is never shown). Reduced motion: no camera sway. `corepack pnpm gate` passes.

## Notes / DO NOT
- T-0053 (3D string and wormhole) builds on this file set later; keep the bead list in `beads.ts` so it can reuse it.
- Reading `src/story/chapters/index.ts` is fine; never edit it.
