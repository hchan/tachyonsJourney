---
id: T-1914
title: The win line over a greyed-out galaxy card does not fail textmax-small at 640x360
kind: bug
status: draft
chapter: ch10
parent: none
priority: low
size: M
model: sonnet
depends: [T-1909]
files: [tools/qa/suites/textmax.ts, tools/qa/suites/textmax.test.ts, src/game/ui/WinMoment.ts, src/game/ui/WinMoment.test.ts]
---

## Goal

Found while building T-1909. At 640x360 and the largest text, `ch10.game` and `ch10.redshift` can print `toast: text "You did it!" under button "Position 5 of 5: ..."`. The galaxy cards now show whole, so the "You did it!" line lies over the last card or two while it is up (under 2 seconds).

`WinMoment` does this by design: with no empty room it may cover a greyed-out control, and the cards are greyed out after a win. The suite does not treat greyed-out controls differently. It reports the line only when the card is too tall to scroll clear of it, which depends on the deal: it showed in a five-card round where the chosen card's shape name wrapped to a line of its own.

Decide which is right: the suite lets the win line cover a greyed-out control, or `WinMoment` shrinks the line to fit the empty strip above the mission line first.

## Acceptance

- [ ] `corepack pnpm qa textmax-small --local --shots` does not report this for any deal of `ch10.game` and `ch10.redshift`, with no `KNOWN` entry for it.
- [ ] A test that fails without the change.
- [ ] Gate green.

## Notes / DO NOT

- DO NOT change any wording.
- The line must still never cover live text or a live control when there is room elsewhere.
