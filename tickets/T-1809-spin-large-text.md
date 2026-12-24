---
id: T-1809
title: The spin game text stays readable at the largest text size
kind: bug
status: ready
chapter: ch01
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/spinpair/SpinPairGame.ts, src/game/minigames/spinpair/SpinPairGame.test.ts]
---
## Goal
Found by `corepack pnpm qa textmax --local` (T-1801), Text size largest.

In `ch01.spin`, at 1280x720 and 1024x768, as it opens and after one miss, the top text is pushed up into the mission line:

- The mission line is printed over the first note ("Your spins are linked! ...").
- The sound caption ("A soft click") covers the same note (seen as it opens at 1280x720 and after a miss at both sizes).
- At 1280x720 after a miss, the mission line is also over "Watch her spins, then make yours with the arrow keys or buttons."

## Acceptance
- [ ] At largest text, 1280x720 and 1024x768, the note, the how-to line, the mission line and the caption do not overlap, checked by screenshot.
- [ ] A test that fails without the change.
- [ ] `corepack pnpm qa textmax --local` reports nothing for this game once its line in `KNOWN` is taken out by hand. Undo that edit before committing: T-1814 clears the list.
- [ ] Gate green.
