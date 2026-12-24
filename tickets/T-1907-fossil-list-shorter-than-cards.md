---
id: T-1907
title: Every fossil card can be seen whole at 640x360 and the largest text
kind: bug
status: ready
chapter: ch08
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1856]
files: [src/game/minigames/fossils/FossilLayersGame.ts, src/game/minigames/fossils/FossilLayersGame.test.ts, tools/qa/suites/textmax.ts]
---

## Goal

Found by the `textmax-small` suite (T-1856). In `ch08.fossils` at 640x360 and the largest text the scrolling list of fossil cards is 59px tall. Once placed, the "Woolly mammoth" and "Stegosaurus" cards wrap to two lines and are 67px tall, so neither can be seen whole (after a miss and after the win). The screen is split into three small scrolling boxes, and the screenshots show words and cards cut through.

## Acceptance

- [ ] At 640x360, largest text, each fossil card can be scrolled into view whole, placed or not.
- [ ] 900x506 and 1280x720 look the same as before.
- [ ] A test that fails without the change.
- [ ] `corepack pnpm qa textmax-small --local --shots` no longer prints this fault, and its lines naming this ticket are gone from `KNOWN` in `tools/qa/suites/textmax.ts`.
- [ ] Gate green.

## Notes / DO NOT

- DO NOT change any wording or the order of the cards.
- `KNOWN` in `tools/qa/suites/textmax.ts`: remove only the entries that name this ticket (by its slug, as `T-new-<slug>`). Change nothing else in that file; other tickets edit it too.
