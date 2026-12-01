---
id: T-0306
title: ch09 ratio text - split game rule from real fact, short win line, glossed terms
kind: content
status: ready
chapter: ch09
parent: T-0296
size: S
model: sonnet
depends: []
files: [src/story/chapters/ch09-smartest-man.ts, src/game/minigames/ratio/RatioMixerGame.ts, src/game/minigames/ratio/RatioMixerGame.test.ts]
---
## Goal
Science and tone review of T-0296. `ch09.fact.ratio` is tagged what-if, but it also states two established facts. The win line is about 35 words and contradicts itself. "Dark matter" and "ratio" are not glossed by the time the child reaches the game. Do not change TARGET (owner decision T-0089).

## Acceptance
- [ ] Split the fact:
  - `ch09.fact.ratio-game` (what-if): "In the game, a 2 : 5 mix of dark matter to dark energy keeps the pull and the push even. That balance is a game rule, not a measurement."
  - `ch09.fact.ratio-real` (established): "In the real universe today, the mix is close to 2 : 5 too (Planck, 2018). But it is not balanced. The push is winning, so the universe is spreading out faster and faster."
  - Both facts appear in ch09 `steps`. Fix any reference to the old id in the same file.
- [ ] Win line: "It balances! In this game, 2 dark matter to 5 dark energy keeps the pull and the push even."
- [ ] Mission: "Mix dark matter (unseen stuff that pulls) and dark energy (a mystery push) until they balance."
- [ ] howToPlay: "Add 2 dark matter for every 5 dark energy. Then press Mix." Use the same text in the ch09 story and the standalone fallback.
- [ ] Line 64 hedges the blunder quote: "Einstein is said to have called his extra push his greatest blunder, his biggest mistake."
- [ ] gate green. Chapter registry tests still pass.
