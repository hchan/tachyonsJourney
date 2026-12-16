---
id: T-1435
title: Panel-open contract keeps an exact list of games that can only be forced open
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: [T-1433, T-1434]
files: [src/game/minigames/panelOpenInput.contract.test.ts, src/game/minigames/string/StringGame.test.ts]
---
## Goal
Record how each game's panel was opened. Games that could only be forced open must match an exact list (expected today: ch12.game only, with its reason: it never calls `missed()`, so there is no real miss panel). Add a StringGame test that taps after the opening ends do nothing. Do not change StringGame.ts.
Fails first: drop ch12 from the list and the contract test fails.
