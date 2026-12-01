---
id: T-0387
title: ch09 mixer mission wording and move the ratio game rule out of the fact cards
kind: content
status: draft
chapter: ch09
parent: T-0144
size: S
model: sonnet
depends: [T-0144, T-0089]
files: [src/story/chapters/ch09-smartest-man.ts, src/game/minigames/ratio/RatioMixerGame.ts, src/game/minigames/ratio/RatioMixerGame.test.ts]
---
## Goal
T-0144 left two ch09 items because RatioMixerGame.ts (its STANDALONE_INIT copies the mission) and RatioMixerGame.test.ts (pins the mission and the `ch09.fact.ratio-game` card) sit outside its files list.

- Mission becomes "Mix pull and push until the meter balances." in ch09 data and in STANDALONE_INIT.
- Remove fact `ch09.fact.ratio-game` and its id from the ch09 steps; put "This balance is a game rule, not a measurement." into the mixer help text. Keep `ratio-real`. howToPlay keeps 2 : 5 (T-0089).
- Update the two RatioMixerGame.test.ts tests that pin the old mission and the ratio-game card.

## Acceptance
- [ ] science-fact-checker and dialogue-tone-editor clean; corepack pnpm gate green.
