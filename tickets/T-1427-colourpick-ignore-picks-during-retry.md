---
id: T-1427
title: Colour Pick ignores particle picks while the retry panel is open
kind: code
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [src/game/minigames/colourpick/ColourPickGame.ts, src/game/minigames/colourpick/ColourPickGame.test.ts]
---
## Goal
`pick()` only checks `isFinished`. Barcode, kitchen and fossils have an `awaitingRetry` guard; Colour Pick does not. After `missed()` opens the retry panel the particle buttons still work: a further wrong pick records a second fail and shows Skip without Retry being pressed, and a right pick wins or advances while the panel is up.
Add `awaitingRetry` (same pattern as the other games): set before `missed()`, cleared in `resetAttempt()` and `build()`. Picks during the panel are silently ignored (no new text). Do not change round dealing or seeds.
Fails first (ColourPickGame.test.ts): 3 wrong picks then 1 more wrong pick: failed-attempt count stays 1 and "Skip for now" stays hidden; a right pick while the panel is open does not win; after Retry picks work again.
Run three-disposal-reviewer afterwards.
