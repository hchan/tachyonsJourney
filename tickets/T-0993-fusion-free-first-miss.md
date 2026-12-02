---
id: T-0993
title: Fusion: the first miss in each attempt re-aims with the hint
kind: feature
chapter: none
parent: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [src/game/minigames/fusion/FusionGame.ts, src/game/minigames/fusion/FusionGame.test.ts]
---
## Goal
Same rule as T-0992 for Fusion: the first miss in each attempt shows the existing hint and lets the player re-aim without calling `missed()`; the second miss does. Reset on retry. Main-session decision 2026-12-02.
## Acceptance
- [ ] Test (fails first): first miss shows the hint and no panel; second miss calls `missed()`; retry resets it.
- [ ] `corepack pnpm gate` exits 0.
## Notes
No new player-facing text. Fusion keeps its own win burst (no winSparkle). Main session runs three-disposal-reviewer.
