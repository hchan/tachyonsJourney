---
id: T-1975
title: Make the black hole game's orbit move as a real oval orbit does
kind: feature
status: ready
chapter: ch06
parent: T-1933
priority: low
size: S
model: sonnet
depends: [T-1943]
files: [src/core/timingRing.ts, src/core/timingRing.test.ts, src/game/minigames/timing/TimingRingGame.ts, src/game/minigames/timing/TimingRingGame.test.ts]
---

## Goal

The game's text says you move slowest at the far end of an oval orbit. In a real orbit the heavy thing sits near one end (at a focus), and you are fastest close to it and slowest far from it. Today Tachyon goes round at a steady angle (`ovalPoint` in TimingRingGame.ts), so on screen he is slowest at both ends and fastest at the top and bottom. For that reason T-1943 drew the black hole in the middle.

Move Tachyon by a real orbit law (a pure function in `src/core`), and draw the black hole at the focus away from the timing target.

## Acceptance

- [ ] On screen, Tachyon is slowest at the target end and fastest at the other end.
- [ ] The black hole is drawn at a focus of the drawn oval, and Tachyon never touches its ring.
- [ ] The timing window is as generous as before, in milliseconds round the far point.
- [ ] A test that fails without the change; gate green.

## Notes / DO NOT

- This changes how the game moves, so it was out of scope for the art ticket.
- Run `science-fact-checker` on the result.
- DO NOT change the wording without a separate decision.
