---
id: T-1277
title: Tests for relativeLuminance bounds and unavailable() fail count
kind: code
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/core/contrast.test.ts, src/game/minigames/PlaceholderMiniGame.test.ts]
---
## Goal
relativeLuminance: black 0, white 1, #fff equals #ffffff. MiniGameFlow.unavailable(): after one fail() it reports failedAttempts 1; a later win() or skip() returns false. Prove red under a local mutation; never commit it.
