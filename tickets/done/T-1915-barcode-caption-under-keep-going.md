---
id: T-1915
title: Keep going does not lie over the sound caption in the barcode game at 640x360 and the largest text
kind: bug
status: dropped
chapter: ch04
parent: none
priority: low
size: S
model: sonnet
depends: [T-1864]
files: [src/game/minigames/barcode/StarBarcodeGame.ts, src/game/minigames/barcode/StarBarcodeGame.test.ts, tools/qa/suites/textmax.ts]
---

## Goal

Seen while building T-1864. At 640x360 and the largest text, once the barcode game is won, Keep going (top left) covers the left edge of the box of the longest sound caption, which the `textmax-small` suite reports as `text "A soft swell as the wormhole glows" under button "Keep going"` in the `toast` and `won` states. The same two lines showed before T-1864, and no `KNOWN` entry covers them. In the screenshots the button covers only the caption's padding, no letters.

The suite puts that caption in itself. So first find out whether a caption a player can get while Keep going is up is ever covered. If none can be, fix the suite instead of the game.

## Acceptance

- [ ] At 640x360, largest text, no caption that can show while Keep going is up is covered by it. Checked by screenshot.
- [ ] A test that fails without the change.
- [ ] `corepack pnpm qa textmax-small --local --shots` no longer reports the two lines above.
- [ ] Gate green.

## Notes / DO NOT

- DO NOT change `SoundCaption.ts`. `askCaptionAside` from it can put the caption beside Menu; check the "You did it!" line there (T-1910).

## Dropped

Duplicate of T-1910: the caption it saw cannot play after a win in this game.
