---
id: T-1793
title: The ratio note says what the 2 to 5 mix is of
kind: content
status: done
chapter: ch09-smartest-man
parent: none
priority: high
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

### Layout at large text (added 2026-12-24)
At the largest text size the counts, notes and message print over each other, before and after the new note. Fix it in `RatioMixerGame.ts`:

4. The top block (concept line, message) and the controls never overlap: the space below the mission line is a column, the controls keep their full height at the bottom, and the top block takes what is left and scrolls inside it (`min-height:0`, `overflow:hidden auto`). If too little is left to read the message, the keys note and rule note give way first (they may move into the scrolling part), never the counts or buttons.
5. A new message is scrolled into view in the top block. Scrolling is instant, moves no focus, and is announced once as today.
6. At normal text size nothing moves at 1280x720 and 1920x1080.

## Acceptance
- Fails first: the changed test pin fails on the old note.
- `git grep -n 'not a measurement' -- src/game/minigames/ratio` finds nothing.
- Fails first: a layout test for points 4 and 5. Before and after screenshots at the largest text (1024, 1280, 1920 wide, each state) show no text over other text or buttons, and at least two full lines of the message in view.
- The longer note still fits its panel at the largest text size (`corepack pnpm qa textmax --local`, or say in the report that it was not run).
- Gate green.
