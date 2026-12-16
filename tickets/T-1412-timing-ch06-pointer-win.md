---
id: T-1412
title: Check a pointer win in the Timing game (ch06)
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/minigames/timing/TimingRingGame.test.ts]
---
## Goal
Only keyboardWin.contract.test.ts checks a won result, and only by keyboard. Add a pointer test: on-time taps report won exactly once. Fails first: show it failing if the win were reported twice or not at all (a local temporary edit, reverted, not committed).
