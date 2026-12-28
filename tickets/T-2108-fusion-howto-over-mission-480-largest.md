---
id: T-2108
title: Fusion game text is drawn over the mission line at 480x270 with largest text
kind: bug
status: draft
chapter: ch02
parent: none
priority: low
size: S
model: sonnet
depends: [T-2092]
files: [src/game/minigames/fusion/FusionGame.ts, src/game/minigames/fusion/FusionGame.test.ts]
---

## Goal

At 480x270 with largest text the fusion game's how-to, and the messages after a launch, run up behind the Hint and
Menu buttons and over the mission line, so none of them reads well. It did so before T-2092 too, when the mission
took four lines instead of two.

## Acceptance

- [ ] A failing-first test: at this size the game's text starts at or below the bottom of the mission line, and any
      part that does not fit can be scrolled to.
- [ ] Both launch buttons stay whole and clear of Privacy; other tested sizes do not change.

## Notes / DO NOT

- Do not shrink the text or the buttons under 44px.
