---
id: T-2128
title: The ratio game's drawing refits when the hint opens or closes, and its tests check the real ring
kind: bug
status: ready
chapter: ch09
parent: T-1933
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/ratio/RatioMixerGame.ts, src/game/minigames/ratio/RatioMixerGame.test.ts]
---

## Goal

Three follow-ups from the leak review of T-1947, found by reading and not yet reproduced:

- Opening or closing the hint may not call `fit()`. If M or E changes Einstein's mood while the hint is open, `say()`
  can shrink or dim the drawing, and it stays so after the hint closes until the next `say()` or resize.
- The high contrast ring test matches the first width-4 `lineStyle`, which is now the scientist's glasses, so a broken
  size ring still passes.
- No ratio test checks that the baked textures are gone after shutdown and after two restarts.

## Acceptance

- [ ] Reproduce the hint problem in the browser first and measure the drawing before, during and after the hint. If it does not happen, change no game code and say so in the report.
- [ ] If it happens: the drawing returns to its full size and strength when the hint closes, with a failing-first test.
- [ ] The high contrast ring test looks only at the calls baked into `ratio-ring`, and fails when the size ring is broken on purpose.
- [ ] A test asserts that the game's own textures are removed on shutdown and do not grow over two restarts.

## Notes / DO NOT

- Do not change `MiniGameScene.ts`. If the fix cannot be made from `RatioMixerGame.ts`, stop and report.
- Do not add an `update()`, and do not let a refit start another refit through its own observer.
- Do not change wording, hit areas or focus order.
