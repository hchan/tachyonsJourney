---
id: T-1166
title: Never trap the player on an unknown mini-game id
kind: bug
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [src/game/Director.ts, src/game/Director.test.ts]
---
## Goal
miniGameInit throws on an unknown id and is called inside play() after the old scene is already stopped, leaving no scene running. Catch it in play() and carry on as skipped to the next step. Director.ts is a shared file: no other agent may touch it.
Acceptance: a test registry chapter with {kind:'minigame', miniGameId:'nope'}: begin() must not throw and the next step's scene starts; red first.
