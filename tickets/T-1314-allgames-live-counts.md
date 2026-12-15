---
id: T-1314
title: allGames contract: equal live counts over three starts
kind: test
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/allGames.contract.test.ts]
---
## Goal
Planner: the contract only checks zero after the final shutdown, so a key listener added twice while running passes. Record listener and DOM counts after the first create, then shutdown and create twice and require the same counts. Failing test first: a stub that adds the same key listener in init and create must be flagged; today it is reported clean.
