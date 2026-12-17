---
id: T-1499
title: tests: free the bonus-game tests from hard-coded placed ids
kind: test
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [src/story/chapters/bonus-games.test.ts, src/game/Director.test.ts]
---
## Goal
Owner decided (2026-12-16, you decide): ch02.kitchen, ch04.barcode and ch08.fossils become steps in their chapters (T-1500 to T-1502); only ch10.redshift stays a bonus-only game (ch10 is a draft, and it repeats ch10.game's mechanic). Prepare tests: in bonus-games.test.ts narrow 'no step names a bonus id' so it only holds for ch10.redshift; in Director.test.ts (around the playBonus tests, ~l.823) use ch10.redshift instead of ch02.kitchen as the bonus game. Tests must pass before and after the chapters change. Edit only these two files; run vitest on them and the gate.
