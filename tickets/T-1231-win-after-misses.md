---
id: T-1231
title: Contract: a win after misses reports them and closes the panel
kind: test
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [src/game/minigames/winSparkle.contract.test.ts]
---
## Goal
Using the existing win drivers: call missed() once, then win. Result is won with failedAttempts 1; Try again, Skip and Hint hidden. Mind the free first miss (freeFirstMiss.contract.test.ts). Fails first: a stub that leaves the panel visible or resets misses is reported.
Tests only; if a test goes red because of a code bug, stop and report, file no code fix. Do not edit the scene harness or any scene code.
