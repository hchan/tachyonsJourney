---
id: T-0615
title: Teardown tests for ZoneBand, Dodge and StarKitchen
kind: task
status: ready
chapter: none
parent: none
priority: low
size: M
model: sonnet
depends: [T-0562]
files: [src/game/minigames/zone/ZoneBandGame.test.ts, src/game/minigames/zone/ZoneBandGame.ts, src/game/minigames/dodge/DodgeGame.test.ts, src/game/minigames/dodge/DodgeGame.ts, src/game/minigames/kitchen/StarKitchenGame.test.ts, src/game/minigames/kitchen/StarKitchenGame.ts]
---
## Goal
Tests that check:
- ZoneBand removes its window keydown/keyup listeners on shutdown, and steering goes back to 0 on blur or pointerleave.
- Dodge works after a restart, with no extra timers.
- StarKitchen's grid keydown listener is gone after shutdown.

Change a `.ts` file only if one of these tests finds a real leak. Run `three-disposal-reviewer` on any change.
## Acceptance
- [ ] Each new test fails on purpose when its cleanup is removed.
- [ ] `corepack pnpm gate` exits 0
- [ ] Do NOT run Prettier outside these files

Risks:
- There is no epic file `tickets/T-0466-*.md`. T-0468 and others still use it as `parent:`, so `tickets:lint` may complain.
- T-0571 adds story data to the startup story chunk (T-0552 budget) and must not cover the sound caption or the attempt panel.
- If T-0562 also edits `allGames.contract.test.ts`, T-0575 has to wait for it.
- T-0573 and T-0574 need the science checker's agreement on the 1900 date and on "about 5 billion years ago".
- T-0615 may find real leaks, which would add changes to the game `.ts` files.
