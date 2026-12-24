---
id: T-1864
title: The sound caption stays off the barcode game's mission line in small windows
kind: bug
status: ready
chapter: ch04
parent: none
priority: low
size: S
model: sonnet
depends: [T-1841, T-1856, T-1901]
files: [src/game/minigames/barcode/StarBarcodeGame.ts, src/game/minigames/barcode/StarBarcodeGame.test.ts, tools/qa/suites/textmax.ts]
---
## Goal
At 640x360 and the largest text, the sound caption covers part of the barcode game's mission line, because T-1826 starts that line higher there. Split out of T-1841. With T-1841, Hint (now top left) covers part of the "nanometres (nm)" label at 640x360 and the largest text (seen in its screenshots).

## Acceptance
- [ ] Screenshots at 640x360 and 900x506, normal and largest text: the longest sound caption covers no part of the mission line, and Hint covers no label.
- [ ] A test that fails without the change.
- [ ] 1024x768 and 1280x720 look the same as before.
- [ ] The two entries naming T-1864 are gone from `KNOWN` in `tools/qa/suites/textmax.ts`, and `corepack pnpm qa textmax-small --local --shots` no longer prints them.
- [ ] Gate green.

## Notes / DO NOT
- DO NOT change `SoundCaption.ts`, which every scene shares. If the fault cannot be fixed without it, stop and report.
