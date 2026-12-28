---
id: T-2107
title: Force game panel covers the second mission line at 480x270 with largest text
kind: bug
status: ready
chapter: ch09
parent: none
priority: low
size: S
model: sonnet
depends: [T-2092]
files: [src/game/minigames/force/ForceGame.ts, src/game/minigames/force/ForceGame.test.ts]
---

## Goal

At 480x270 with largest text the force game's panel starts above the bottom of the mission line, so the lower half of
"pushes the wire" is cut off. It covered more before T-2092, when the mission took four lines instead of two.

## Acceptance

- [ ] A failing-first test: at this size the panel starts at or below the bottom of the mission line.
- [ ] All six direction buttons stay whole and clear of Privacy; other tested sizes do not change.

## Notes / DO NOT

- Do not shrink the text or the buttons under 44px.
