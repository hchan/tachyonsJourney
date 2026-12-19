---
id: T-1614
title: Mini-game intro line rollout for DodgeGame (ch01.game, ch11.game), FusionGame (ch02.game), StarKitchenGame (ch02.kitchen), PlatformerGame (ch03.game, ch08.game)
kind: code
chapter: none
status: ready
priority: normal
size: S
model: sonnet
parent: none
depends: [T-1603]
files: [src/game/minigames/dodge/DodgeGame.ts, src/game/minigames/fusion/FusionGame.ts, src/game/minigames/kitchen/StarKitchenGame.ts, src/game/minigames/platformer/PlatformerGame.ts, src/game/minigames/intro.contract.test.ts]
---
## Goal
T-1603 added `introLine(spec, parent, ownAttr?)` in `src/game/minigames/introLine.ts`: it renders `spec.intro` as a `<p data-mini-intro>` DOM line before the how-to-play line, and nothing when the intro is blank. ForceGame, FossilLayersGame and SpinPairGame use it. Wire it into: DodgeGame (ch01.game, ch11.game), FusionGame (ch02.game), StarKitchenGame (ch02.kitchen), PlatformerGame (ch03.game, ch08.game), in the same place relative to the how-to-play text as ForceGame does. Add each game id the scenes serve to `INTRO_GAMES` in `src/game/minigames/intro.contract.test.ts` (id, family, chapterId from the chapter data). No story text changes: games whose spec has no `intro` must render exactly as before.

## Acceptance
- Fails first: the new `INTRO_GAMES` rows fail before the scenes call `introLine`.
- Existing DOM snapshot and contract tests pass unchanged (no empty intro node).
- Gate green. code-reviewer and three-disposal-reviewer run before landing.
