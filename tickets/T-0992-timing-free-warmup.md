---
id: T-0992
title: Timing: the first mistimed tap in each attempt is a free warm-up
kind: feature
chapter: none
parent: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [src/game/minigames/timing/TimingRingGame.ts, src/game/minigames/timing/TimingRingGame.test.ts]
---
## Goal
Today every mistimed tap in the Timing ring opens the retry panel at once. Copy the Platformer's free first fall: the first mistimed tap in each attempt shows the existing hint line, keeps progress and the widened window, and does not call `missed()`; the second does. Reset the free try on retry. Main-session decision 2026-12-02 (owner delegated).
## Acceptance
- [ ] Test (fails first): one wrong tap shows the hint, panel stays closed, no miss; a second wrong tap calls `missed()`; after retry the free try is back.
- [ ] Held-key guard (T-0951/T-0964 contract) still holds.
- [ ] `corepack pnpm gate` exits 0.
## Notes
Read node_modules/phaser/skills/input-keyboard-mouse-touch and time-and-timers SKILL.md. No new player-facing text; reuse the hint line. Main session runs three-disposal-reviewer.
