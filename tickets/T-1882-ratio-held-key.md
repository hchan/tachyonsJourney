---
id: T-1882
title: A key held from a fact card must not press the Ratio Mixer's first button
kind: bug
status: draft
chapter: ch09
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/ratio/RatioMixerGame.ts, src/game/minigames/ratio/RatioMixerGame.test.ts]
---
## Goal
Seen in headless Chrome with real key events while building T-1873. Chapter 9, last fact card before the Ratio Mixer (step 3), focus on the page body: holding Enter carries its auto-repeat keydowns onto the focused "+ Dark matter" button, and each one presses it (8 repeats, 8 presses). Holding Space with repeats presses it once, on release. The buttons built by `mk` have no repeat guard; other games' buttons cancel a repeat Enter or Space keydown.

## Acceptance
- [ ] A test that fails first: a repeat Enter or Space keydown on a mixer button has its default action cancelled, a fresh one does not.
- [ ] Checked in headless Chrome: Enter and Space held from the fact card leave the Dark matter count unchanged.
- [ ] Gate green.

## Notes / DO NOT
- DO NOT change the M, N, E, R or Enter shortcuts.
