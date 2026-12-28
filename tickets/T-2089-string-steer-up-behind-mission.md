---
id: T-2089
title: Tachyon steered fully up goes behind the mission line with largest text
kind: bug
status: ready
chapter: ch12
parent: T-1933
priority: low
size: S
model: sonnet
depends: [T-2082, T-2081]
files: [src/game/minigames/string/StringGame.ts, src/game/minigames/string/StringGame.test.ts]
---

## Goal

At 640x360 with the largest text size, holding Up or dragging far above the string takes Tachyon behind the words of
the mission line, where he is mostly hidden. The upward steering limit (`steerRange(true)`) is measured from the screen
top, not from the mission line. Found while building T-2082; the limit is the same before and after it.

## Acceptance

- [ ] A failing-first test: at this size, fully steered up, Tachyon's picture can still be seen and does not cover the
      mission words.
- [ ] Up still moves him visibly, and layouts at the other tested sizes do not change.

## Notes / DO NOT

- Changing the steering limit changes how much he slows. Say how in the report.
- Small leftovers from the T-2082 reviews, for the same builder: `resetAttempt()` should clear `heldY`, and a pointer held
  about 30 game px above a swaying string moves in and out of the "home" zone, so Tachyon swings slowly (add a test).
- From the T-2081 review, for the same builder: hiding Skip can end the squeezed layout as the glide starts, which moves the
  string in a narrow range of window heights (`fitText`, `squeezeBlock`); and the restart test for the squeezed layout should
  resize after the restart and check the layout.
