---
id: T-1224
title: Edge-case tests for hasProgress and bonusGames
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/core/save.test.ts, src/core/bonusGames.test.ts]
---
## Goal
hasProgress: one case per branch (only ending, only endingsFound, only completedChapters). bonusGames: empty registry, empty completed list, same extra id in two chapters. Tests only; if one goes red, stop and report, file no code fix.
