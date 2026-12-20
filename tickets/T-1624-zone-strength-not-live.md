---
id: T-1624
title: Stop the Zone game strength readout talking on every key press
kind: bug
status: ready
chapter: ch05
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/zone/ZoneBandGame.ts, src/game/minigames/zone/ZoneBandGame.test.ts]
---
## Goal
`ZoneBandGame.ts` ~line 147 gives the strength readout `role="status"` (implicitly live). It sits between the Weaker and Stronger buttons, so every arrow press is read out, and it competes with the game's own status line (~107-108). The project rule is one announced line per game (comment in `attemptPanel.ts` ~90).

Remove the status role from the readout and expose the value to assistive tech on the buttons instead, for example `aria-describedby` pointing at the readout. Visible text and layout unchanged; no player-facing string changes.

## Acceptance
- Fails first: in push mode, the game's DOM has exactly one element that is live (`aria-live` or `role` status/alert/log).
- Both buttons reference the readout (or otherwise expose its value), checked in a test.
- Existing Zone and contract tests pass. Gate green. code-reviewer and three-disposal-reviewer run before landing.
