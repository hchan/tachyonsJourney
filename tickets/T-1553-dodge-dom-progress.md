---
id: T-1553
title: Dodge game shows its journey progress as DOM text
kind: code
chapter: none
status: ready
priority: normal
size: M
model: sonnet
parent: none
depends: []
files: [src/game/minigames/dodge/DodgeGame.ts, src/game/minigames/dodge/DodgeGame.test.ts, src/core/dodge.ts, src/core/dodge.test.ts]
---
## Goal
Polish audit (2026-12-19). DodgeGame (ch01 and other chapters) draws progress only on the canvas (~l.221), so screen readers hear none. Add a pure helper in src/core/dodge.ts that rounds progress down to 10% steps and returns "Journey: N% of the way". Show its text in a DOM line inside the game's overlay from the start of play ("Journey: 0% of the way"). Update the line only when the 10% step changes. Remove the node on shutdown, as the existing overlay does.
## Acceptance
- Fails first: a core test for the helper (0, 9, 10, 99, 100%, and clamped out-of-range values) and a scene test that the line exists at start and updates.
- The gate is green.
