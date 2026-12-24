---
id: T-1911
title: Words in the timing ring game do not lie on each other at 640x360 and the largest text
kind: bug
status: ready
chapter: ch06
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1856]
files: [src/game/minigames/timing/TimingRingGame.ts, src/game/minigames/timing/TimingRingGame.test.ts, tools/qa/suites/textmax.ts]
---

## Goal

Found by the `textmax-small` suite (T-1856). In `ch06.game` at 640x360 and the largest text the mission line is drawn over the scrolled line that starts "An orbit is a path around something heavy" (as it opens, after a miss and after the win), and as the game opens the "Privacy" link covers the line that starts "In this game, Tachyon circles on an oval" (both seen in screenshots).

## Acceptance

- [ ] At 640x360, largest text, the mission line and "Privacy" lie over no other words, at the start, after a miss and after the win.
- [ ] A test that fails without the change.
- [ ] `corepack pnpm qa textmax-small --local --shots` no longer prints this fault, and its lines naming this ticket are gone from `KNOWN` in `tools/qa/suites/textmax.ts`.
- [ ] Gate green.

## Notes / DO NOT

- The "You did it!" line over this game's words was T-1889's, which has landed.
- DO NOT change any wording.
- `KNOWN` in `tools/qa/suites/textmax.ts`: remove only the entries that name this ticket (by its slug, as `T-new-<slug>`). Change nothing else in that file; other tickets edit it too.
