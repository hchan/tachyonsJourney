---
id: T-1910
title: A long sound caption does not lie under the win line at 640x360 and the largest text
kind: bug
status: draft
chapter: all
parent: none
priority: low
size: S
model: sonnet
depends: [T-1856, T-1901]
files: [src/game/ui/WinMoment.ts, src/game/ui/WinMoment.test.ts, tools/qa/suites/textmax.ts]
---

## Goal

Found by the `textmax-small` suite (T-1856). At 640x360 and the largest text, while the "You did it!" line shows, it covers the first words of the longest sound caption ("A soft swell as the wormhole glows") beside Menu, in `ch04.game`, `ch09.game`, `ch11.game` and `ch12.game`.

The suite puts that caption in after the win line has been placed. The captions seen in real wins ("A bright rising chime", "A soft click") were clear of the line in the screenshots of other games. So first find out whether a caption a player can get at a win is ever covered. If none can be, fix the suite instead of the game.

## Acceptance

- [ ] At 640x360, largest text, no caption that can show while the win line is up is covered by it. Checked by screenshot in the four games.
- [ ] A test that fails without the change.
- [ ] `corepack pnpm qa textmax-small --local --shots` passes without the `KNOWN` entry that names this ticket.
- [ ] Gate green.

## Notes / DO NOT

- T-1901 moves the caption back to the centre outside the platform games. Check this again after it lands.
- DO NOT change any wording or move the buttons.
- `KNOWN` in `tools/qa/suites/textmax.ts`: remove only the entries that name this ticket (by its slug, as `T-new-<slug>`). Change nothing else in that file; other tickets edit it too.
