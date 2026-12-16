---
id: T-1443
title: Title runs Continue and New game once on a double press
kind: code
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/scenes/TitleScene.ts, src/game/scenes/TitleScene.test.ts]
---
## Goal
`onContinue` calls `director.begin()` with no guard, and with no saved progress `onNewGame` calls `newGame()` directly. Scene stops are queued until the next frame, so a second click lands on live buttons. Add a leaving flag in TitleScene (not Director.ts), cleared in teardown so the T-1260 restart tests still pass. Silent guard is enough (you decide). New game and Erase confirm paths must still work after a No.
Fails first: two Continue clicks with no wait call `begin` once; two New game clicks with no save call `newGame` once. Read node_modules/phaser/skills/scenes/SKILL.md first.
