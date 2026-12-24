---
id: T-1910
title: After a win, textmax-small checks a caption no player can get there
kind: bug
status: ready
chapter: all
parent: none
priority: high
size: S
model: sonnet
depends: [T-1856, T-1901, T-1864]
files: [tools/qa/suites/textmax.ts, tools/qa/suites/textmax.test.ts, docs/UI-SCALE.md, docs/TESTING.md]
---

## Goal

`corepack pnpm qa textmax-small --local` fails on master since T-1901 centred the sound caption: in nearly every game at 640x360, after a win, "A soft swell as the wormhole glows" runs under Keep going (`toast` and `won` states, 32 findings).

No player can get that caption there. The suite writes the longest caption of the whole game into the page, but that one plays only with the ending scene's wormhole (`src/core/audio/wormholeCue.ts`). After a win a mini-game shows the win cue ("A bright rising chime"), then clicks and string notes, all much shorter. The game is right; make the suite test what a player can see.

## Acceptance

- [ ] First list, from the code, which captions can show in a mini-game after a win, `ch12.game` included. If one of them does run under a button or the win line, stop and report.
- [ ] In the `toast` and `won` states the suite measures the longest of those. The other states keep the present caption, unless it is as simple to use the longest one a mini-game can show there too.
- [ ] A unit test ties the new constant to the caption data, so a longer win caption fails it, as the test for `LONGEST_CAPTION` does.
- [ ] `corepack pnpm qa textmax-small --local` reports no caption findings after a win, and passes without the `KNOWN` entry `T-new-small-caption-over-win-line`, which is deleted.
- [ ] The docs that describe the caption check match, if they mention it.
- [ ] Gate green.

## Notes / DO NOT

- DO NOT change the game, its wording or its layout.
- DO NOT add `KNOWN` entries to hide the findings. Remove only the entry that names this ticket; other tickets edit that list too.
- Pictures of the findings: `ch09.game-640x360-won.png` shows the words readable and only the end of the dark pill under the button.
