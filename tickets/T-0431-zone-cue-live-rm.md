---
id: T-0431
title: Zone band: live reduced motion and a non-colour cue
kind: feature
status: ready
chapter: all
size: S
model: sonnet
depends: [T-0429]
files: [src/game/minigames/zone/ZoneBandGame.ts, src/game/minigames/zone/ZoneBandGame.test.ts]
---

## Goal

Override `onReducedMotionChange`. The band (teal) and the planet (blue) differ only by colour: give the band edge marks and DOM text "In the zone" (aria-live polite) while inside. Tests: live toggle, and the DOM text appears when in the zone.

Do NOT run Prettier outside these files. No dependency changes. Run `corepack pnpm gate`.

## Acceptance

- New tests fail first, then pass. Gate exits 0.
