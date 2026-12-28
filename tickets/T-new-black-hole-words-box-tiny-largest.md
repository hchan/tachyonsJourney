---
id: T-new
title: Black hole game words have almost no room at 480 x 270 with the largest text
kind: bug
status: draft
chapter: ch06
parent: T-1933
priority: normal
size: S
model: sonnet
depends: [T-2021]
files: [src/game/minigames/timing/TimingRingGame.ts, src/game/minigames/timing/TimingRingGame.test.ts]
---

## Goal

In a 480 x 270 window with the largest text, the mission line reaches down to about the top of the Privacy link. The
scrolling box for the game's own words, which sits between the two, is then only a few pixels tall. The count of good
taps and the game's messages cannot be seen, although a screen reader still gets them. Seen in headless Chrome while
building T-2021, both with and without that ticket's change, in normal and high contrast.

## Acceptance

- [ ] At 480 x 270 with the largest text, the count and the newest message can be read, by scrolling if need be (a test
      that fails without the change, and pictures).
- [ ] Layouts at normal text do not change.

## Notes / DO NOT

- Do not change any wording.
