---
id: T-1168
title: Pin Try another ending after a replay ending
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: [T-1166]
files: [src/game/Director.test.ts]
---
## Goal
After an ending chosen in a replay, tryAnotherEnding() rewinds the real save. Pin that completedChapters and endingsFound are kept, ending is null, and Continue opens the choice. Pin test: passes today; prove it can fail by temporarily removing the rewindTo call, then restore.
