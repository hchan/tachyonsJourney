---
id: T-1808
title: The redshift game text stays readable at the largest text size
kind: bug
status: ready
chapter: ch10
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/redshift/RedshiftGame.ts, src/game/minigames/redshift/RedshiftGame.test.ts]
---
## Goal
Found by `corepack pnpm qa textmax --local` (T-1801), Text size largest.

In `ch10.game` and `ch10.redshift` (both the redshift scene), at 1280x720 and 1024x768:

- "Round 1 of 2" lies under the second and third galaxy cards, as it opens and after a miss.
- As it opens, the strip explanation ("Each strip goes from violet on the left ...") is printed over Ingrid's line.
- After a miss, the same explanation is printed over "Not yet, and that's fine! ...".

The mission line under the Hint button (1024x768) is T-1800, not this ticket.

## Acceptance
- [ ] At largest text, 1280x720 and 1024x768, the round line, the cards, the explanation and the feedback do not overlap, checked by screenshot.
- [ ] A test that fails without the change.
- [ ] `corepack pnpm qa textmax --local` reports nothing for this game once its line in `KNOWN` is taken out by hand. Undo that edit before committing: T-1814 clears the list.
- [ ] Gate green.
