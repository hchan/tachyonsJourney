---
id: T-new
title: The Big Bang flash rectangle never shows
kind: bug
status: draft
chapter: ch01
parent: T-1933
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/scenes/setpieces/BigBangScene.ts, src/game/scenes/setpieces/BigBangScene.test.ts, src/game/scenes/setpieces/BigBangScene.flashRate.test.ts]
---

## Goal

`BigBangScene` makes its flash with `add.rectangle(..., FLASH_COLOUR, 0)`. The last argument is the fill alpha, and the
drawn alpha is fill alpha times object alpha, so `setAlpha` never shows anything: the designed flash (`FLASH_COLOUR` at
0.55, fading over 900 ms) has not been on screen. A capture at 0.3 s of the build before T-2043 is pure black. The flash
rate tests only read the values passed to `setAlpha`, so they pass either way.

T-2043 left this alone ("no brighter than now"): the glow's 450 ms rise is now the one brightening. Decide whether
that is enough (then remove the dead rectangle and its flash rules, keeping a test on the glow) or whether the designed
flash should show.

## Acceptance

- [ ] Either the rectangle and its dead handling are gone and the flash rate tests watch the glow, or the flash shows and
      the flash plus the glow together are never brighter than the designed flash over black.
- [ ] Still at most one brightening, and no large saturated red.

## Notes / DO NOT

- Do not just change the 0 to 1: the flash would then be drawn over the glow and add to it.
