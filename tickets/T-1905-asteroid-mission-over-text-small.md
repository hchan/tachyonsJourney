---
id: T-1905
title: The mission line in the asteroid game does not lie on other words at 640x360 and the largest text
kind: bug
status: ready
chapter: ch11
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1856]
files: [src/game/minigames/dodge/DodgeGame.ts, src/game/minigames/dodge/DodgeGame.test.ts, tools/qa/suites/textmax.ts]
---

## Goal

Found by the `textmax-small` suite (T-1856). In `ch11.game` at 640x360 and the largest text, as the game opens, the mission line is drawn over the line that starts "Asteroids are rocky leftovers" (seen in its screenshot).

## Acceptance

- [ ] At 640x360, largest text, the mission line lies over no other words, as the game opens and while it runs.
- [ ] `ch01.game`, which shares the scene, is checked too.
- [ ] A test that fails without the change.
- [ ] `corepack pnpm qa textmax-small --local --shots` no longer prints this fault, and its lines naming this ticket are gone from `KNOWN` in `tools/qa/suites/textmax.ts`.
- [ ] Gate green.

## Notes / DO NOT

- The "You did it!" line over this game's words was T-1889's, which has landed.
- DO NOT change any wording.
- `KNOWN` in `tools/qa/suites/textmax.ts`: remove only the entries that name this ticket (by its slug, as `T-new-<slug>`). Change nothing else in that file; other tickets edit it too.
