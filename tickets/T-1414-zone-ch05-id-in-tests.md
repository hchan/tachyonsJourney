---
id: T-1414
title: ZoneBandGame tests never use the ch05 id (the ch05 cases run with ch04.game)
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/minigames/zone/ZoneBandGame.test.ts]
---
## Goal
`src/game/scenes/minigameMap.ts` maps `ch05.game` and `ch07.game` to the Zone scene. `ZoneBandGame.test.ts` mentions `ch07.game` but the ch05 describe blocks ("water cue (ch05)", "second hold (ch05)") run with `ch04.game` and `chapterId: 'ch04-escape-into-the-vacuum'`; `ch05` never appears as an id. Read `ZoneBandGame.ts` to see whether the game keys off the id or the spec fields. Make the ch05 cases use the real `ch05.game` spec id and the real ch05 chapter id (take them from CHAPTERS, do not hand-type), and keep any ch04 use only if something still needs it. Fails first: show that a ch05 case fails when the game's ch05 behaviour is removed (local edit, reverted, not committed). This unblocks T-1413, whose guard needs every chapter that shares a game to appear in its test file.
