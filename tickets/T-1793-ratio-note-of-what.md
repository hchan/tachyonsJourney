---
id: T-1793
title: The ratio note says what the 2 to 5 mix is of
kind: content
status: ready
chapter: ch09-smartest-man
parent: none
priority: low
size: S
model: sonnet
depends: [T-1784]
files: [src/story/miniGameLines.ts, src/game/minigames/ratio/RatioMixerGame.ts, src/game/minigames/ratio/RatioMixerGame.test.ts, docs/SCIENCE-NOTES.md]
---
## Goal
Three optional points from the science check of T-1784. Use the wording exactly.

1. `RATIO_LINES.ruleNote` in `miniGameLines.ts` becomes: "In the real universe, dark matter to dark energy is close to 2 : 5. The balancing is a rule we made up for this game." Update the test that pins it.
2. The doc comment on `RatioMixerGame` still says "the ratio is a game rule, not a measurement". It should say the 2 : 5 mix is measured (`ch09.fact.ratio-real`), and that it balances is the game rule. Comment only.
3. `docs/SCIENCE-NOTES.md`, row SN-005: add "Our species first appeared roughly 300,000 years ago." to the correct-value column, unless the row already gives that date.

## Acceptance
- Fails first: the changed test pin fails on the old note.
- `git grep -n 'not a measurement' -- src/game/minigames/ratio` finds nothing.
- The longer note still fits its panel at the largest text size (`corepack pnpm qa textmax --local`, or say in the report that it was not run).
- Gate green.
