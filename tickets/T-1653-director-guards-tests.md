---
id: T-1653
title: Test the Director guards that have no test
kind: task
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/Director.guards.test.ts]
---
## Goal
New test file. Cover in Director.ts: playBonus refusing when the chapter is a placeholder (~line 323) and when a normal step of that chapter already plays the bonus id (~line 325); tryAnotherEnding returning false when no chapter has a choice step; eraseSave when storage clear works but the save write throws, and the other way round (only both-throw is tested today). Copy fakeRunner and memoryStorage setups locally the way Director.test.ts does, with small made-up chapter lists. Do not edit Director.ts.

## Acceptance
- Each branch returns false and starts no scene; eraseSave returns false in both half-failure cases. Fails first: flip one guard in Director.ts temporarily to show a test red (never commit). Run whole-folder vitest src/game, typecheck, lint.
