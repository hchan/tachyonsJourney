---
id: T-1579
title: Force wrong-answer line uses the short finger-trick wording
kind: content
chapter: 9
status: ready
priority: low
size: XS
model: sonnet
parent: none
depends: [T-1578]
files: [src/game/minigames/force/ForceGame.ts, src/game/minigames/force/ForceGame.test.ts]
---
## Goal
After T-1575 the ch09.force hint gives the left-hand rule in a short form, but `WRONG_HINT` in ForceGame.ts (~l.58), said after one wrong answer, still uses the long form. Recommended wording (owner may veto), matching the hint, tag established (Fleming's left-hand rule):
"Not quite. Make a corner with your left hand. Pointer: field, N to S. Middle: current. Thumb: which way the wire moves."
## Acceptance
- Fails first: ForceGame.test.ts expects the new WRONG_HINT text and no "three fingers".
- One live region still; no other player-facing string changes.
- The gate is green.
