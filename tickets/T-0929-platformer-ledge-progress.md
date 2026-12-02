---
id: T-0929
title: Platformer says which ledge you are on
kind: feature
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/platformer/PlatformerGame.ts, src/game/minigames/platformer/PlatformerGame.test.ts]
---
## Goal
Check first that nothing already shows climb progress (T-0915 added Garry's energy-stage line on ch03; keep it). Add a polite progress line "Ledge 3 of 7" that updates only when the player lands on a higher ledge than before (never per frame), used on ch03 and ch08. Keep exactly one aria-live region: put the text in the existing persistent status element or the existing live region, not a new live region. New string draft for owner.
## Acceptance
- [ ] Fails first: after landing on platform index 2, the progress text reads "Ledge 3 of N"; it does not change on a fall back to the checkpoint.
- [ ] `corepack pnpm gate` exits 0. Main session runs three-disposal-reviewer.
