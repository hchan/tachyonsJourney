---
id: T-1576
title: StarBarcode howToPlay glosses "elements"
kind: content
chapter: 4
status: ready
priority: low
size: XS
model: sonnet
parent: none
depends: []
files: [src/story/chapters/ch04-escape-into-the-vacuum.ts, src/story/chapters/ch04-barcode-text.test.ts, docs/story/CHAPTERS.md]
---
## Goal
The tone check found "elements" in the ch04.barcode `howToPlay` is not explained before the player needs it (the hint explains it only after a miss). Recommended wording (owner may veto): "Each star shows dark lines in its light. Pick the elements (kinds of atom) that make those lines, with a click, a tap or keys 1 to 4. Then press Check or Enter."
## Acceptance
- Fails first: new ch04-barcode-text.test.ts checks the ch04.barcode howToPlay contains "(kinds of atom)".
- The gate is green.
