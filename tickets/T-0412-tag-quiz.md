---
id: T-0412
title: Fact book quiz - tested, best idea or what-if?
kind: code
status: ready
chapter: none
size: M
model: sonnet
depends: []
files: [src/core/tagQuiz.ts, src/core/tagQuiz.test.ts, src/game/ui/TagQuizPanel.ts, src/game/ui/TagQuizPanel.test.ts, src/game/ui/FactBookPanel.ts, src/game/ui/FactBookPanel.test.ts]
---

## Goal

A short optional quiz opened from the Fact book (button shown only when at least 3 facts are unlocked). It asks, for facts the player has unlocked, which tag each has: Established, Best idea or What if. Every answer gets a kind explanation of the right tag; there is no score, no fail state and no timer. `src/core/tagQuiz.ts` is pure (seeded, deterministic question order, unlocked facts only). The panel is DOM text, keyboard and screen-reader friendly, text via `uiFont()`, focus returns to the Fact book on close, and every node and listener is removed on close and on scene shutdown. Do NOT run Prettier outside these files.

## Acceptance

- Core test: deterministic with a seed, unlocked facts only. Panel tests: keyboard path, focus return, teardown.
- Report every new player-facing string. `corepack pnpm gate` exits 0.
