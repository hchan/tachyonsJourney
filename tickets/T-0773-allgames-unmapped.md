---
id: T-0773
title: allGames contract also covers built mini-games that are not mapped yet (redshift)
kind: task
status: ready
chapter: none
parent: none
priority: high
size: S
model: sonnet
depends: []
files: [src/game/minigames/allGames.contract.test.ts]
---
## Goal
The cross-game contract (Skip after two misses, no leftovers after shutdown or restart) only loops over `MINIGAME_SCENES`. `RedshiftGame` is built but not mapped, so it is never checked. Add an `UNMAPPED` list of `{ id, load }` entries (redshift first) and run the same cases on it.
## Acceptance
- [ ] Test (fails first): every `src/game/minigames/*/*Game.ts` is either in `MINIGAME_SCENES` or in `UNMAPPED` (read with `import.meta.glob` or `fs`). It fails today on redshift.
- [ ] The redshift cases pass for both values of `reducedMotion`. `corepack pnpm gate` exits 0.
## Notes / DO NOT
- Do not edit minigameMap.ts, keys.ts, main.ts or RedshiftGame.ts. If redshift fails the contract, stop and file a `T-new` bug.
