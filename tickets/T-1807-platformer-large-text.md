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
depends: [T-1812]
files: [src/game/minigames/platformer/PlatformerGame.ts, src/game/minigames/platformer/PlatformerGame.test.ts]
---
## Goal
Found by `corepack pnpm qa textmax --local` (T-1801), Text size largest.

In `ch03.game` and `ch08.game` (both the platformer), at 1280x720, in every state, the "Privacy" link sits over the Jump button.

Seen in the same screenshots, not reported by the suite: the instructions run off the bottom of the window.

The mission line under Menu and Hint is T-1800, not this ticket.

## Acceptance
- [ ] At largest text, 1280x720 and 1024x768, the Jump button is clear of the Privacy link, checked by screenshot.
- [ ] A test that fails without the change.
- [ ] `corepack pnpm qa textmax --local` reports nothing for this game once its line in `KNOWN` is taken out by hand. Undo that edit before committing: T-1814 clears the list.
- [ ] Gate green.
