---
id: T-1804
title: The barcode labels stay readable at the largest text size
kind: bug
status: ready
chapter: ch04
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/barcode/StarBarcodeGame.ts, src/game/minigames/barcode/StarBarcodeGame.test.ts]
---
## Goal
Found by `corepack pnpm qa textmax --local` (T-1801), Text size largest.

In `ch04.barcode`, at 1280x720 and 1024x768, as it opens:

- "Round 1 of 2" is printed over the axis numbers 500 and 550.
- The strip names wrap into each other: "Hydrogen (key 1)", "Helium (key 2)", "Sodium (key 3) 589.0 + 589.6 pair", "Calcium (key 4)".

## Acceptance
- [ ] At largest text, 1280x720 and 1024x768, the round line, the axis numbers and the strip names do not overlap, checked by screenshot.
- [ ] A test that fails without the change.
- [ ] `corepack pnpm qa textmax --local` reports nothing for this game once its line in `KNOWN` is taken out by hand. Undo that edit before committing: T-1814 clears the list.
- [ ] Gate green.
