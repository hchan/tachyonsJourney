---
id: T-1906
title: The Privacy link stays off the colour pick game's last particle and hint in small windows
kind: bug
status: ready
chapter: ch04
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1856]
files: [src/game/minigames/colourpick/ColourPickGame.ts, src/game/minigames/colourpick/ColourPickGame.test.ts, tools/qa/suites/textmax.ts]
---

## Goal

Found by the `textmax-small` suite (T-1856). In `ch04.game` at the largest text the "Privacy" link covers the bottom right corner of particle 6 at 640x360 (seen after the win, scrolled to the end), and covers the end of the wrong-pick line ("That one is a bit too ...") at 900x506.

## Acceptance

- [ ] At 640x360 and 900x506, largest text, "Privacy" covers no particle button and no words, at the start, after a wrong pick and after the win, scrolled to the end.
- [ ] A test that fails without the change.
- [ ] `corepack pnpm qa textmax-small --local --shots` no longer prints this fault, and its lines naming this ticket are gone from `KNOWN` in `tools/qa/suites/textmax.ts`.
- [ ] Gate green.

## Notes / DO NOT

- T-1886 (this game's mission line over its scrolled text) has landed; it did not move the Privacy link. T-1896 is the same game at 480x270.
- DO NOT change any wording or remove the Privacy link.
- `KNOWN` in `tools/qa/suites/textmax.ts`: remove only the entries that name this ticket (by its slug, as `T-new-<slug>`). Change nothing else in that file; other tickets edit it too.
