---
id: T-0399
title: Full keyboard control for the zone game (ch05, ch07)
kind: code
status: ready
chapter: none
size: S
model: sonnet
depends: [T-0397]
files:
  - src/game/minigames/zone/ZoneBandGame.ts
  - src/game/minigames/zone/ZoneBandGame.test.ts
---

## Goal

The on-screen steer buttons listen only to pointer events, so Enter or Space on a focused button does nothing. In ch07 push mode, Space and "Shoot" always fire strength 0.25. Make the steer buttons real keyboard-operable buttons, and let keyboard players choose the shot strength (for example hold to charge, or arrow keys to set it, with the strength shown as DOM text). No one-button mode (main-session decision 2026-12-01). Remove every new listener on shutdown. Keep the difficulty tests in `src/core/zone.ts` green.

Do NOT run Prettier on files outside this list.

## Acceptance

- New tests fail first: Enter on a focused steer button steers; a keyboard-only ch07 run can choose two different strengths and win with the harness.
- `corepack pnpm gate` exits 0. The main session runs three-disposal-reviewer.
