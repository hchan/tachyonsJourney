---
id: T-1157
title: Pointer-only input guard (no mouse-only or touch-only listeners)
kind: task
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/minigames/pointerOnly.contract.test.ts]
---
## Goal
Regression guard. Scan src (non-test) for mousedown, mousemove, mouseup, touchstart, touchend listeners; allow only pointer events or Phaser input.on('pointer*') (and any verified exceptions with a reason). Read the hits in ZoneBandGame, PlatformerGame, StringGame, RedshiftGame and connectSynth before deciding. If none is mouse-only the test is a pure guard: prove it red with a temp added mousedown listener, then revert.
