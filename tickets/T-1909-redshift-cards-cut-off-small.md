---
id: T-1909
title: The galaxy cards of the redshift game can be seen whole at 640x360 and the largest text
kind: bug
status: ready
chapter: ch10
parent: none
priority: high
size: S
model: sonnet
depends: [T-1856]
files: [src/game/minigames/redshift/RedshiftGame.ts, src/game/minigames/redshift/RedshiftGame.test.ts, tools/qa/suites/textmax.ts]
---

## Goal

Found by the `textmax-small` suite (T-1856). In `ch10.game` and `ch10.redshift` at 640x360 and the largest text the row of galaxy cards is cut off: the wavelength on a card ("Line at 441 nm"), which the player has to read to play, is sliced through and no card can be scrolled into view whole. It is so as the game opens, with the hint open, after a miss and after the win (seen in screenshots).

## Acceptance

- [ ] At 640x360, largest text, every card can be seen whole with its wavelength, in both games, at the start, after a miss and after the win.
- [ ] 900x506 and 1280x720 look the same as before.
- [ ] A test that fails without the change.
- [ ] `corepack pnpm qa textmax-small --local --shots` no longer prints this fault, and its lines naming this ticket are gone from `KNOWN` in `tools/qa/suites/textmax.ts`.
- [ ] Gate green.

## Notes / DO NOT

- DO NOT change any wording or the science.
- `KNOWN` in `tools/qa/suites/textmax.ts`: remove only the entries that name this ticket (by its slug, as `T-new-<slug>`). Change nothing else in that file; other tickets edit it too.
