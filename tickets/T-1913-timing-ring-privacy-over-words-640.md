---
id: T-1913
title: The Privacy link does not cover the timing ring game's words at 640x360 and normal or large text
kind: bug
status: draft
chapter: ch06
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1911]
files: [src/game/minigames/timing/TimingRingGame.ts, src/game/minigames/timing/TimingRingGame.test.ts]
---

## Goal

Seen in screenshots while building T-1911, and there before it. In `ch06.game` at 640x360 with `normal` or `large` text, the "Privacy" link lies over the line that starts "In this game, Tachyon circles on an oval" as the game opens. T-1911 only changes the layout when the words would reach the mission line, which does not happen at these two sizes.

## Acceptance

- [ ] At 640x360, `normal` and `large` text, "Privacy" lies over no words, at the start, after a miss and after the win.
- [ ] 640x360 at the largest text stays as T-1911 left it.
- [ ] A test that fails without the change.
- [ ] Gate green.

## Notes / DO NOT

- Do not move the Privacy link: it is shared by every scene.
- DO NOT change any wording.
