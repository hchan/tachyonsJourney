---
id: T-0014
title: Fusion mini-game (ch2) as a playable v0 and the first fun check
kind: feature
status: ready
chapter: ch02
parent: none
size: M
model: sonnet
depends: [T-0012]
files: [src/game/minigames/fusion/FusionGame.ts, src/game/actors/Hydrogen.ts, src/core/fusion.ts, src/core/fusion.test.ts]
---
## Goal
Red proton with a blue electron on a tilted ellipse; Harry arrives from the north, Helen from the west; a tap launches each; fusion succeeds when arrival times differ by less than the window. Burst on success. Playable standalone via ?scene=fusion before the Director exists. Fun check: let 2-3 kids play; pass if at least two replay unprompted.

## Acceptance
- [ ] Window-edge unit tests; human check recorded in the ticket.
