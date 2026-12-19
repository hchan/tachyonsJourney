---
id: T-1617
title: Keep the mini-game intro line clear of the mission line
kind: bug
status: ready
chapter: none
parent: none
priority: normal
size: M
model: sonnet
depends: [T-1616]
files: [src/game/minigames/ratio/RatioMixerGame.ts, src/game/minigames/redshift/RedshiftGame.ts, src/game/minigames/colourpick/ColourPickGame.ts, src/game/minigames/barcode/StarBarcodeGame.ts, src/game/minigames/zone/ZoneBandGame.ts, src/game/minigames/string/StringGame.ts, src/game/minigames/intro.contract.test.ts, src/game/minigames/ratio/RatioMixerGame.test.ts]
---
## Goal
`introLine(spec, parent)` (`src/game/minigames/introLine.ts`) appends a static `<p data-mini-intro>` to `parent`. In six games the parent is a full-screen root anchored at the top (`top:0` or `inset:0`): RatioMixerGame (~line 305), RedshiftGame (~320), ColourPickGame (~101), StarBarcodeGame (~333), ZoneBandGame (~98, `this.dom`) and StringGame (~312, check its root style). There the intro paints from the very top and a two-line intro overlaps the scene's mission line at `MISSION_TOP` (`MiniGameScene.ts:90`). Today only ch01.spin, ch08.fossils and ch09 have intro data, so nothing overlaps yet; this fixes it before more intros arrive.

Move each of these calls so the intro sits in the game's bottom-anchored text block, just before the how-to-play text, as ForceGame and TimingRingGame already do (their root is `bottom:12px`). If a game has no such block, give the intro its own absolutely positioned slot at `top:${MISSION_CLEAR}` or lower, without covering other text. Do not change `introLine.ts`.

Also in these files:
- StarBarcodeGame: rename the private method `introLine()` (~line 172, used at ~132 and ~148) to `roundIntroText()`, so it is not confused with the imported `introLine`.
- RatioMixerGame: `root` goes through `trackDom` twice (~303 and ~347). Keep one.

No player-facing string changes. A game whose spec has no `intro` renders exactly as before.

## Acceptance
- Fails first: add a check to `intro.contract.test.ts` that, for every `INTRO_GAMES` row given a test intro, the intro's containing block is not anchored at the top of the screen. That means no ancestor up to the overlay root has `top` of 0 or `inset:0` unless the intro itself is absolutely positioned at or below `MISSION_CLEAR`. The check fails for these six games before the change and passes for the others.
- Existing DOM, how-to-play and contract tests pass unchanged.
- Gate green. code-reviewer and three-disposal-reviewer run before landing.
