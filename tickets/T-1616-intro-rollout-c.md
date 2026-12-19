---
id: T-1616
title: Mini-game intro line rollout for RatioMixerGame (ch09.game), RedshiftGame (ch10.game, ch10.redshift), StringGame (ch12.game)
kind: code
chapter: none
status: ready
priority: normal
size: S
model: sonnet
parent: none
depends: [T-1615]
files: [src/game/minigames/ratio/RatioMixerGame.ts, src/game/minigames/redshift/RedshiftGame.ts, src/game/minigames/string/StringGame.ts, src/game/minigames/intro.contract.test.ts]
---
## Goal
T-1603 added `introLine(spec, parent, ownAttr?)` in `src/game/minigames/introLine.ts`: it renders `spec.intro` as a `<p data-mini-intro>` DOM line before the how-to-play line, and nothing when the intro is blank. ForceGame, FossilLayersGame and SpinPairGame use it. Wire it into: RatioMixerGame (ch09.game), RedshiftGame (ch10.game, ch10.redshift), StringGame (ch12.game), in the same place relative to the how-to-play text as ForceGame does. Add each game id the scenes serve to `INTRO_GAMES` in `src/game/minigames/intro.contract.test.ts` (id, family, chapterId from the chapter data). No story text changes: games whose spec has no `intro` must render exactly as before.

## Acceptance
- Fails first: the new `INTRO_GAMES` rows fail before the scenes call `introLine`.
- Existing DOM snapshot and contract tests pass unchanged (no empty intro node).
- Gate green. code-reviewer and three-disposal-reviewer run before landing.
