---
id: T-2024
title: Black hole game words have almost no room at 480 x 270 with the largest text
kind: bug
status: ready
chapter: ch06
parent: T-1933
priority: normal
size: S
model: sonnet
depends: [T-2021, T-2020]
files: [src/game/minigames/timing/TimingRingGame.ts, src/game/minigames/timing/TimingRingGame.test.ts, src/game/minigames/frameMotion.contract.test.ts]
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
- [ ] `shade()` gives the words their dark edge whenever they cross any part of the lit stretch, also its ends, which
      with reduced motion reach further up and down than the black hole's glow does (from the T-2021 review, by reading).
- [ ] A test pauses the scene with the Menu, shuts it down, starts it again and finds Tachyon at the start of his lap.
- [ ] `frameMotion.contract.test.ts` no longer says the calm orbit "runs 1.5x slower" (text only).

## Notes / DO NOT

- Do not change any wording.
