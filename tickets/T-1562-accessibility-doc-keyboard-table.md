---
id: T-1562
title: ACCESSIBILITY.md keyboard table covers every mini-game
kind: docs
chapter: all
status: ready
priority: normal
size: S
model: sonnet
parent: none
depends: [T-1557]
files: [docs/ACCESSIBILITY.md, src/game/accessibilityDoc.test.ts]
---
## Goal
The keyboard table is the "audit of master, 2026-12-01". It is missing Spin pair, Star kitchen, Star barcode, Fossil layers, Force and Redshift, and its Colour pick row lacks the 1-6 keys (T-1538). Copy the current rows from docs/KEYBOARD.md (read only), and drop the stale audit date. Add the Kitchen picked-tile cue (T-1557) under "Colour cues".
## Acceptance
- Fails first: a test checks that every scene class in `MINIGAME_SCENES` has a row in the table.
- The gate is green.
