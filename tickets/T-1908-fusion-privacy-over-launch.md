---
id: T-1908
title: The Privacy link stays off the fusion game's button at 640x360 and the largest text
kind: bug
status: ready
chapter: ch02
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1856]
files: [src/game/minigames/fusion/FusionGame.ts, src/game/minigames/fusion/FusionGame.test.ts, tools/qa/suites/textmax.ts]
---

## Goal

Found by the `textmax-small` suite (T-1856). In `ch02.game` at 640x360 and the largest text, after the win, the "Privacy" link and the "Launch new hydrogen" button lie over each other (seen in its screenshot).

## Acceptance

- [ ] At 640x360, largest text, "Privacy" and "Launch new hydrogen" do not overlap, during the game and after the win.
- [ ] A test that fails without the change.
- [ ] `corepack pnpm qa textmax-small --local --shots` no longer prints this fault, and its lines naming this ticket are gone from `KNOWN` in `tools/qa/suites/textmax.ts`.
- [ ] Gate green.

## Notes / DO NOT

- DO NOT change any wording or remove the Privacy link.
- `KNOWN` in `tools/qa/suites/textmax.ts`: remove only the entries that name this ticket (by its slug, as `T-new-<slug>`). Change nothing else in that file; other tickets edit it too.
