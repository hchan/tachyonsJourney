---
id: T-1615
title: Mini-game intro line rollout for StarBarcodeGame (ch04.barcode), ColourPickGame (ch04.game), ZoneBandGame (ch05.game, ch07.game), TimingRingGame (ch06.game)
kind: code
chapter: none
status: ready
priority: normal
size: S
model: sonnet
parent: none
depends: [T-1614]
files: [src/game/minigames/barcode/StarBarcodeGame.ts, src/game/minigames/colourpick/ColourPickGame.ts, src/game/minigames/zone/ZoneBandGame.ts, src/game/minigames/timing/TimingRingGame.ts, src/game/minigames/intro.contract.test.ts]
---
## Goal
T-1603 added `introLine(spec, parent, ownAttr?)` in `src/game/minigames/introLine.ts`: it renders `spec.intro` as a `<p data-mini-intro>` DOM line before the how-to-play line, and nothing when the intro is blank. ForceGame, FossilLayersGame and SpinPairGame use it. Wire it into: StarBarcodeGame (ch04.barcode), ColourPickGame (ch04.game), ZoneBandGame (ch05.game, ch07.game), TimingRingGame (ch06.game), in the same place relative to the how-to-play text as ForceGame does. Add each game id the scenes serve to `INTRO_GAMES` in `src/game/minigames/intro.contract.test.ts` (id, family, chapterId from the chapter data). No story text changes: games whose spec has no `intro` must render exactly as before.

## Acceptance
- Fails first: the new `INTRO_GAMES` rows fail before the scenes call `introLine`.
- Existing DOM snapshot and contract tests pass unchanged (no empty intro node).
- Gate green. code-reviewer and three-disposal-reviewer run before landing.
