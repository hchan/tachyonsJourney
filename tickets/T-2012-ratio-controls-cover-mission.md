---
id: T-2012
title: Ratio mixer controls cover the mission line in a very small window
kind: bug
status: draft
chapter: ch09
parent: none
priority: low
size: S
model: sonnet
depends: []
files: [src/game/minigames/ratio/RatioMixerGame.ts, src/game/minigames/ratio/RatioMixerGame.test.ts]
---

## Goal

Seen while building T-1982, and there before it: at 480x270 with the largest text (browser zoom),
the counts line and the buttons are drawn over the mission line, so neither reads well. It happens
without the hint ever being opened.

## Acceptance

- [ ] At 480x270 with the largest text, the mission, counts and buttons do not overlap.
- [ ] Larger windows look as they did.

## Notes / DO NOT

- DO NOT change rules, wording or focus order.
