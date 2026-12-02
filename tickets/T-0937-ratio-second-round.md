---
id: T-0937
title: Ratio mixer second round, 4 to 10 (same ratio, bigger amounts)
kind: feature
status: ready
chapter: ch09
parent: none
priority: high
size: M
model: sonnet
depends: [T-0921]
files: [src/core/ratio.ts, src/core/ratio.test.ts, src/game/minigames/ratio/RatioMixerGame.ts, src/game/minigames/ratio/RatioMixerGame.test.ts]
---
## Goal
At the moment one balance wins. Add rounds `[{2,5},{4,10}]`; `judge` takes the round's target. Round 2 teaches that a ratio stays the same when you scale it. Its line is a draft for the owner: "Twice as much of each still balances." Keep the ch09.fact.ratio-real comment.
## Acceptance
- [ ] Fails first: in `ratio.test.ts`, 4:10 is balanced in round 2 and 2:5 is not. In the game test, the first balance does not call `win`.
- [ ] `corepack pnpm gate` exits 0. Main session runs three-disposal-reviewer and science-fact-checker.
