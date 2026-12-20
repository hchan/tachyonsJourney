---
id: T-1642
title: Extend the canvas-text guard to 2D canvas drawing
kind: task
status: ready
chapter: none
parent: none
priority: low
size: S
model: sonnet
depends: []
files: [src/game/noCanvasText.test.ts]
---
## Goal
The guard only catches Phaser add.text and bitmapText. Text drawn with ctx.fillText or strokeText would get through. No violation exists in src/ today; close the gap in the guard.

## Acceptance
- Fails first: a self-test that findCanvasText('ctx.fillText("a",0,0)') returns one hit; red until the patterns are added. If src/ then has a real hit, STOP and report. Gate green.
