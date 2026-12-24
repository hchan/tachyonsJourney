---
id: T-1807
title: The Privacy link stays off the Jump button at the largest text size
kind: bug
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/platformer/PlatformerGame.ts, src/game/minigames/platformer/PlatformerGame.test.ts, tools/qa/suites/textmax.ts]
---
## Goal
Found by `corepack pnpm qa textmax --local` (T-1801), Text size largest.

In `ch03.game` and `ch08.game` (both the platformer), at 1280x720, in every state, the "Privacy" link sits over the Jump button.

Seen in the same screenshots, not reported by the suite: the instructions run off the bottom of the window.

The mission line under Menu and Hint is T-1800, not this ticket.

## Acceptance
- [ ] At largest text, 1280x720 and 1024x768, the Jump button is clear of the Privacy link, checked by screenshot.
- [ ] A test that fails without the change.
- [ ] The entry for this ticket is removed from `KNOWN` in `tools/qa/suites/textmax.ts` and `qa textmax --local` passes for this game.
- [ ] Gate green.
