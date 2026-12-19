---
id: T-1556
title: Force game keeps the player's place on Try again and honours Try it easier
kind: bug
chapter: ch09-smartest-man
status: ready
priority: high
size: M
model: sonnet
parent: none
depends: []
files: [src/game/minigames/force/ForceGame.ts, src/game/minigames/force/ForceGame.test.ts, src/core/force.ts, src/core/force.test.ts, src/game/minigames/freeFirstMiss.contract.test.ts, docs/MINIGAMES.md, src/game/noGameOverIds.doc.test.ts]
---
## Goal
`resetAttempt()` sets `index = 0`, so one wrong push after four right ones sends a child back to question 1. The class comment says a miss "keeps the question". ForceGame is the only game that never reads `miniInit.difficulty`, so "Try it easier" does nothing. The first wrong push should only show a hint, as in the other games (the free first miss). Recommended wording (owner may veto): the retry line "No problem, try this one again." and the hint "Not quite. Hold up your left hand: pointer finger for the field, N to S, middle finger for the current, thumb for the push."
## Acceptance
- Fails first: after a miss, a retry keeps `index`.
- Gentle difficulty gives 3 questions.
- The first wrong push shows only the hint, without the fail panel.
- ForceGame is removed from `NO_FREE_FIRST_MISS`, and MINIGAMES.md is updated by hand.
- No new listeners or timers left after teardown.
- The gate is green.
