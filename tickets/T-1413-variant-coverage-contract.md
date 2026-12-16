---
id: T-1413
title: Guard that every chapter sharing a mini-game is tested in that game's own test file
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/minigames/variantCoverage.contract.test.ts]
---
## Goal
Dodge (ch01, ch11), Platformer (ch03, ch08) and Zone (ch05, ch07) each serve two chapters (see `src/game/scenes/minigameMap.ts`). ch11 had no Dodge test until T-1411. Add a contract test: for every game scene used by more than one chapter id, the game's own test file must mention each chapter id. Derive the list from `minigameMap.ts` and `CHAPTERS`, not by hand, and read test files with `node:fs` from the repo (no Chrome, no build). Fails first: show it failing against the pre-T-1411 Dodge test file (`git show 0710ced:src/game/minigames/dodge/DodgeGame.test.ts`, in a temp copy) or, if Platformer or Zone lack a chapter, report that gap as a follow-up instead of editing their tests.
