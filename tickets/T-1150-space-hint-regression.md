---
id: T-1150
title: Space after Try again must not toggle the Hint button
kind: bug
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [src/game/minigames/timing/TimingRingGame.ts, src/game/minigames/platformer/PlatformerGame.ts, src/game/minigames/heldKey.contract.test.ts]
---
## Goal
From the code-reviewer on T-1148 (b07fad1). retry() now focuses Hint; a browser clicks a focused button on Space release, so in the timing and platformer games (Space taps/jumps) every press also opens or closes the hint. Before T-1148 focus fell to body. Fix: TimingRing resetAttempt() refocuses its game area (the element it focuses around line 181); Platformer resetAttempt() focuses firstButton. Check every other Space-using game (grep keydown-SPACE) and apply the same. Add a contract case: after Try again, pressing Space must not show the hint, in every game. Acceptance: contract red on b07fad1, green after. No story or wording changes.
