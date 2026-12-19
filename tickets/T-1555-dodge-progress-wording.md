---
id: T-1555
title: Dodge progress line reads "N% of the way there"
kind: code
chapter: none
status: ready
priority: low
size: S
model: sonnet
parent: none
depends: []
files: [src/core/dodge.ts, src/core/dodge.test.ts, src/game/minigames/dodge/DodgeGame.test.ts]
---
## Goal
Tone review of T-1553 (2026-12-19): "Journey: 40% of the way" reads like a label stuck onto half a sentence, and ch01 is about keeping up, not about reaching a place. `progressText` in src/core/dodge.ts (~l.126) returns `${progressStep(fraction)}% of the way there`. Update the tests that pin the old text.
## Acceptance
- Fails first: progressText(0.4) returns "40% of the way there".
- No "Journey:" prefix is left in src/.
- The gate is green.
