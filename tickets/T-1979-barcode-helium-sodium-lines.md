---
id: T-1979
title: The barcode star pairs helium's line with sodium's
kind: bug
status: draft
chapter: ch04
parent: T-1933
priority: normal
size: S
model: sonnet
depends: [T-1953]
files: [src/game/minigames/barcode/StarBarcodeGame.ts, src/game/minigames/barcode/StarBarcodeGame.test.ts]
---

## Goal

When the mystery star holds both helium and sodium, `layoutLines` groups helium's 587.6 nm line with sodium's 589.0 nm line (under 1.5 nm apart) and draws them as a doublet with a bracket, leaving sodium's 589.6 nm line on its own. In design pixels the star shows lines near x 780, 789 and 790, while the helium row has 783 and the sodium row 783 and 793. So the star does not match the rows a player compares it with, and the bracket marks the wrong pair.

Draw every line of the star where the same line is drawn in its element row, and bracket only a real doublet of one element.

## Acceptance

- [ ] A test that fails without the change: for a star with helium and sodium, each element's line x positions are all among the star's.
- [ ] A picture of that star beside all four rows, opened and judged, in normal and high contrast.

## Notes / DO NOT

- Found while building T-1953, which left line positions unchanged. The wavelengths in `src/core/spectralLines.ts` are correct; do not change them.
