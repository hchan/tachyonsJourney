---
id: T-0482
title: Give a control focus after build() in eight mini-games
kind: task
status: ready
priority: medium
chapter: all
parent: T-0478
size: M
model: sonnet
depends: [T-0478]
files: [src/game/minigames/a11y.contract.test.ts, src/game/minigames/dodge/DodgeGame.ts, src/game/minigames/fusion/FusionGame.ts, src/game/minigames/string/StringGame.ts, src/game/minigames/timing/TimingRingGame.ts, src/game/minigames/platformer/PlatformerGame.ts, src/game/minigames/ratio/RatioMixerGame.ts, src/game/minigames/spinpair/SpinPairGame.ts, src/game/minigames/zone/ZoneBandGame.ts]
---
## Goal

Only colourpick focuses a control after build(). Dodge (DodgeGame.ts:70), fusion (FusionGame.ts:75), string (StringGame.ts:58) and timing (TimingRingGame.ts:54) have no buttons at all; platformer (PlatformerGame.ts:46), ratio (RatioMixerGame.ts:64), spinpair (SpinPairGame.ts:76) and zone (ZoneBandGame.ts:63) have buttons but focus none. Decide per game (a focusable start or action control, or focus the first button), split by game as needed (add each game file to `files:`), and remove the `focus` entries from KNOWN_FAILURES. Dodge and ratio are being changed by T-0473 and T-0481: land after them.

## Acceptance

- [ ] Every listed game has a focused control after build().
- [ ] `corepack pnpm gate` exits 0.
