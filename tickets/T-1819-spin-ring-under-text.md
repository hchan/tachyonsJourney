---
id: T-1819
title: Keep the spin ring and lit dot clear of the words at the largest text size
kind: bug
status: ready
chapter: ch01
parent: none
priority: low
size: S
model: sonnet
depends: [T-1809]
files: [src/game/minigames/spinpair/SpinPairGame.ts, src/game/minigames/spinpair/SpinPairGame.test.ts]
---
## Goal
Found while building T-1809, by screenshot; `qa textmax` does not report words over canvas drawing.

In `ch01.spin` with Text size largest, at 1280x720 and 1024x768, the text block lies over the ring and the dot drawn on the canvas at the centre. While a yellow lit dot is under a white line (for example "make yours") those letters are hard to read, and the words partly hide the ring. The move line and the arrow glyph still name the spin.

## Acceptance
- [ ] At largest text, 1280x720 and 1024x768, the words stay readable while each of the four dots is lit, checked by screenshot, and the lit dot can still be seen.
- [ ] A test that fails without the change.
- [ ] The layout at normal text size looks the same as before.
- [ ] Gate green.
