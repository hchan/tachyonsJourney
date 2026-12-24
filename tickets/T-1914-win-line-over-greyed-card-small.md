---
id: T-1914
title: The win line over a greyed-out card does not fail textmax-small at 640x360
kind: bug
status: ready
chapter: all
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1909, T-1910, T-1907]
files: [tools/qa/suites/textmax.ts, tools/qa/suites/textmax.test.ts, docs/UI-SCALE.md]
---

## Goal

Found while building T-1909. At 640x360 and the largest text, `ch10.game` and `ch10.redshift` can print `toast: text "You did it!" under button "Position 5 of 5: ..."`. The galaxy cards now show whole, so the "You did it!" line lies over the last card or two while it is up (under 2 seconds).

`WinMoment` does this by design: with no empty room it may cover a greyed-out control, and the cards are greyed out after a win. The suite does not treat greyed-out controls differently. It reports the line only when the card is too tall to scroll clear of it, which depends on the deal: it showed in a five-card round where the chosen card's shape name wrapped to a line of its own.

Since T-1907 `ch08.fossils` prints the same for `button "Fossil: T. rex"`.

Decided: the game is right (T-1867 allows this when there is no other room), so change the suite. It lets the win line, and only the win line, lie over a greyed-out control (`:disabled` or `aria-disabled="true"`, as `readScreen` in `src/game/ui/WinMoment.ts` counts them).

## Acceptance

- [ ] `corepack pnpm qa textmax-small --local --shots` does not report this for any deal of `ch08.fossils`, `ch10.game` and `ch10.redshift`, with no `KNOWN` entry for it.
- [ ] It still reports the win line over live text or a live control, and any other text under a greyed-out control. Unit tests cover both.
- [ ] A test that fails without the change.
- [ ] Gate green.

## Notes / DO NOT

- DO NOT change any wording.
- DO NOT change the game.
