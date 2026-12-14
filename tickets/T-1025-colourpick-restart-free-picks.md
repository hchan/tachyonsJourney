---
id: T-1025
title: ColourPick restart clears the free wrong picks
kind: test
chapter: none
parent: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/colourpick/ColourPickGame.test.ts]
---
## Goal
Add a test: two wrong picks, shutdown, create, two more wrong picks, and the miss panel stays hidden. Fail-first: stop resetting the counter in create, confirm red, restore.

Test-only: change no game code. Verify first that the gap still exists on master; if it does not, make no commit and report that.
