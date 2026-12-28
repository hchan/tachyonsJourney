---
id: T-2060
title: The Big Bang flash rectangle never shows
kind: bug
status: ready
chapter: ch01
parent: T-1933
priority: normal
size: S
model: sonnet
depends: [T-2061]
files: [src/game/scenes/setpieces/BigBangScene.ts, src/game/scenes/setpieces/BigBangScene.test.ts, src/game/scenes/setpieces/BigBangScene.flashRate.test.ts, src/core/bigbangBeats.ts, src/core/bigbangBeats.test.ts]
---

## Goal

`BigBangScene` makes its flash with `add.rectangle(..., FLASH_COLOUR, 0)`. The last argument is the fill alpha, and the
drawn alpha is fill alpha times object alpha, so `setAlpha` never shows anything: the designed flash (`FLASH_COLOUR` at
0.55, fading over 900 ms) has not been on screen. A capture at 0.3 s of the build before T-2043 is pure black. The flash
rate tests only read the values passed to `setAlpha`, so they pass either way.

T-2043 left this alone: the glow's 450 ms rise is now the one brightening. Decided by the main session: that is enough.
Remove the dead rectangle and its flash handling, and point the flash rate tests at the glow that is really drawn.

## Acceptance

- [ ] The rectangle and its dead handling are gone, and the flash rate tests watch the glow: they fail if the glow
      brightens more than once or faster than now.
- [ ] Still at most one brightening, and no large saturated red.
- [ ] The flash tests cover the first 500 ms (now skipped), the clumps, the sparks, reduced motion and Tachyon's arrival.
- [ ] Turning reduced motion on mid-scene fades the sparks out instead of removing them at once.
- [ ] The caption may wrap, and its shade follows, in windows under about 430 px wide with the largest text.
- [ ] Turning reduced motion on during the scream fades from the size, angle and opacity on screen, without a jump or a
      sudden end (`src/core/bigbangBeats.ts:65-67`). A test covers it.
- [ ] The caption shade is written only when it changes, not every frame (`BigBangScene.ts:417`).

## Notes / DO NOT

- Do not make the old flash visible: it would add to the glow.
- Not at the same time as the scream frames ticket (same files).
