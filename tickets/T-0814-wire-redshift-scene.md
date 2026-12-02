---
id: T-0814
title: Wire RedshiftGame as a scene and map the ch10.redshift bonus id
kind: task
status: ready
chapter: ch10
parent: T-0812
priority: high
size: M
model: sonnet
depends: []
files: [src/game/scenes/keys.ts, src/game/scenes/lazyScenes.ts, src/game/scenes/minigameMap.ts, src/game/scenes/minigameMap.test.ts, src/game/minigames/redshift/RedshiftGame.ts, src/game/minigames/allGames.contract.test.ts, src/game/minigames/a11y.contract.test.ts, src/game/minigames/reducedMotion.contract.test.ts]
---
## Goal
- Add `SceneKey.Redshift = 'minigame-redshift'` and a lazy loader for it.
- Map `'ch10.redshift': SceneKey.Redshift` and add `'ch10.redshift'` to `BONUS_MINIGAME_IDS`.
- RedshiftGame calls `super(SceneKey.Redshift)`; remove the "not wired" comment.
- Remove RedshiftGame from `UNMAPPED`; replace `REDSHIFT_ID` with the literal `'ch10.redshift'` in both contract suites (replaces T-0771).
ch10 is still a placeholder, so bonusGames hides the id and players see no change.
## Acceptance
- [ ] Adding `'ch10.redshift'` to BONUS_MINIGAME_IDS first makes minigameMap.test.ts fail; it passes after the mapping.
- [ ] contractIds.test.ts and allGames.contract.test.ts pass. `corepack pnpm gate` exits 0. (Main session runs three-disposal-reviewer.)
## Notes / DO NOT
Do not map `ch10.game` (T-0816 does). Do not edit Director.ts, src/core/redshift.ts or chapter data. If keys.test.ts fails, stop and file a T-new ticket.
