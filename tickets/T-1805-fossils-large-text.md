---
id: T-1805
title: The fossil layers stay on screen at the largest text size
kind: bug
status: ready
chapter: ch08
parent: none
priority: high
size: S
model: sonnet
depends: []
files: [src/game/minigames/fossils/FossilLayersGame.ts, src/game/minigames/fossils/FossilLayersGame.test.ts]
---
## Goal
Found by `corepack pnpm qa textmax --local` (T-1801), Text size largest.

In `ch08.fossils`, at 1280x720 and 1024x768, the stack of layer buttons is pushed up:

- The layer buttons cover the mission line, the sound caption and (at 1280x720) the status line "Pick a fossil to start.".
- Once the five cards are placed, the top layers (4 and 5 at 1280x720, 5 at 1024x768) are above the window and cannot be reached.
- At 1280x720, as it opens, the "Privacy" link sits over the Trilobite card.

## Acceptance
- [ ] At largest text, 1280x720 and 1024x768, all five layers can be reached and no button covers text, checked by screenshot.
- [ ] A test that fails without the change.
- [ ] `corepack pnpm qa textmax --local` reports nothing for this game once its line in `KNOWN` is taken out by hand. Undo that edit before committing: T-1814 clears the list.
- [ ] Gate green.
