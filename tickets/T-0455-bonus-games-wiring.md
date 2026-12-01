---
id: T-0455
title: Wire the three bonus games (families, keys, loaders, map)
kind: feature
status: ready
chapter: all
parent: T-0448
size: S
model: sonnet
priority: normal
depends: [T-0422, T-0423, T-0429, T-0430, T-0431, T-0432, T-0433, T-0450, T-0452, T-0454, T-0445]
files: [src/story/types.ts, src/game/scenes/keys.ts, src/game/scenes/lazyScenes.ts, src/game/scenes/minigameMap.ts, src/game/minigames/textScale.test.ts]
---

## Goal

Shared-file ticket. Add 3 `MiniGameFamily` values (`merge-chain`, `line-match`, `layer-sort`), 3 scene keys, 3 lazy loaders and 3 map rows; add the three files to `TEXT_SCALE_FILES`. (Depends on T-0445 because that ticket also edits `types.ts` and `keys.ts`.) Do NOT run Prettier outside these files.

## Acceptance

- [ ] the all-games contract test (`allGames.contract.test.ts`) runs all 3 games
- [ ] `corepack pnpm gate` exits 0
