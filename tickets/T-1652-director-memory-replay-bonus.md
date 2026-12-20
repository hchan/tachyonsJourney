---
id: T-1652
title: Test GPU memory after chapter replay, bonus and dev mini-game entry
kind: task
status: ready
chapter: none
parent: none
priority: high
size: S
model: sonnet
depends: []
files: [src/game/Director.memory.test.ts]
---
## Goal
CLAUDE.md: leaving a chapter must bring renderer.info.memory back to its earlier value. Today's memory tests follow only playChapter then exitToTitle. Add cases, using the existing helpers (leaks(), pendingMounts), for replayChapter to its end, playBonus ch10.redshift finished (back to Explore) and startMiniGame finished (back to Title). Keep any helper refactor inside this file; STOP and report if it outgrows it. Do not edit Director.ts.

## Acceptance
- Each case gives leaks(r) equal to []. Fails first: a mocked MiniGameStage.dispose that does nothing makes the bonus case red (temporary, never committed). Run whole-folder vitest src/game, typecheck, lint.
