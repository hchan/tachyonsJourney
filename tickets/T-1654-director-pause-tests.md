---
id: T-1654
title: Test that pause state clears when the player leaves a scene
kind: task
status: ready
chapter: none
parent: none
priority: low
size: S
model: sonnet
depends: []
files: [src/game/Director.pause.test.ts]
---
## Goal
New test file. exitToTitle resets isPaused without telling the runner to resume; no test covers it. After pause then exitToTitle, paused is false; a following resume() makes no runner call; after begin(), a new pause pauses the new scene's key. Copy fakeRunner locally. Do not edit Director.ts.

## Acceptance
- Those assertions pass. Fails first: temporarily stop exitToTitle clearing isPaused to show red (never commit). Run whole-folder vitest src/game, typecheck, lint.
