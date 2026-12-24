---
id: T-1777
title: Space on the Hint button no longer taps in the timing game
kind: bug
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/timing/TimingRingGame.ts, src/game/minigames/timing/TimingRingGame.test.ts]
---
## Goal
`TimingRingGame.ts` taps on every `keydown-SPACE`. With the Hint button focused, Space opens the hint and also taps, so asking for help can cost a miss.

- Ignore Space while focus is on a button that is not the game's own tap control, if it has one. Its own control must still tap exactly once per press.
- Space with nothing focused taps as before.

## Acceptance
- Fails first: Space with a Hint button focused does not tap; Space with the body focused does.
- Gate green, including build.
