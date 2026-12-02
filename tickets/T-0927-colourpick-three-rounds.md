---
id: T-0927
title: Colour pick has three rounds with a narrowing wavelength gap
kind: feature
status: ready
chapter: ch04
parent: none
priority: high
size: M
model: sonnet
depends: []
files: [src/core/colourpick.ts, src/core/colourpick.test.ts, src/game/minigames/colourpick/ColourPickGame.ts, src/game/minigames/colourpick/ColourPickGame.test.ts]
---
## Goal
Ch04's colour pick is won with one click, so there is no ramp. Make it three rounds, each with a smaller gap between the decoy wavelengths and Garry's (530 nm): gentle 60/50/45, normal 45/35/25, never below `MIN_GAP_NM`. Show "Round 2 of 3" in the live message. A wrong pick shows the existing hint line in the live region and keeps the round; it does not call `missed()` (main-session decision 2026-12-01: no restart from round 1 on a wrong pick). Rounds reset only on retry/restart. New strings are draft for owner.
## Acceptance
- [ ] Fails first: `roundGap(2,'normal') < roundGap(0,'normal')`, and every round's nearest decoy is at least `MIN_GAP_NM` from 530.
- [ ] Scene test: three correct picks call `win()` once; the message reads "Round 2 of 3" after the first correct pick; a wrong pick keeps the round.
- [ ] `corepack pnpm gate` exits 0.
## Notes / DO NOT
Do not touch MiniGameScene.ts or attemptPanel.ts (T-0920 in flight). Main session runs three-disposal-reviewer.
