---
id: T-1457
title: SpinPair tests cover Try it easier and Try again from round 2
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/minigames/spinpair/SpinPairGame.test.ts]
---
## Goal
`resetAttempt` (SpinPairGame.ts:101-111) rebuilds the current round at the gentle level in a loop (:105-106), but the only "easier" test misses in round 1, so the loop never runs. Tests only; do not edit the game. Win round 1, miss twice in round 2, press Try it easier: `state.round === 2`, the round-2 rule, and `ROUND_LENGTHS.gentle[1]` moves. Then miss again and press Try again: round and sequence stay the same.
Fails first: replace :104-106 with `createSpinPair(seed, difficulty)` alone; the new test goes red.
