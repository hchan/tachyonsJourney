---
id: T-1547
title: Force legend names the dot and the cross and what they point
kind: content
chapter: ch09-smartest-man
status: ready
priority: normal
size: S
model: sonnet
parent: none
depends: [T-1543]
files: [src/game/minigames/force/ForceGame.ts, src/game/minigames/force/ForceGame.test.ts]
---
## Goal
Owner decision (2026-12-19). Screen readers announce the symbols alone as "black circle" and "multiplication x". LEGEND_LINE (ForceGame.ts ~l.53) becomes exactly:
"A dot ● means the field or current points out of the screen, at you. A cross ✕ means it points into the screen."
## Acceptance
- Fails first: ForceGame.test.ts (~l.68) expects the new text. The gate is green.
