---
id: T-2058
title: The Big Bang caption stays clear of the Privacy link, Skip and Menu in very small windows
kind: bug
status: ready
chapter: ch01
parent: T-1933
priority: low
size: S
model: sonnet
depends: []
files: [src/game/scenes/setpieces/BigBangScene.ts, src/game/scenes/setpieces/BigBangScene.test.ts]
---

## Goal

At 480x270 with the largest text, the Privacy link in the bottom right corner sits over the last letter of
"THE BIG BANG". This was so before T-2043.

Also (from T-2069, merged into this ticket): in a 320x180 window (1280x720 at 400% zoom) with the largest text, the caption
wraps to two lines of 60 px. The top of the first line is under Skip, Menu and the sound caption, and the Privacy link
covers the end of the second.

## Acceptance

- [ ] At 480x270, 640x360 and 1280x720 with the largest text the whole caption is clear of the Privacy link.
- [ ] The caption still keeps clear of the Skip and Menu buttons and of Tachyon as far as it did.
- [ ] At 320x180 with the largest text all of the caption can be read: Skip, Menu and Privacy do not cover it.
- [ ] At 400x720, 427x240 and 1280x720 the caption stays as large as it is now, unless it touches one of those buttons.

## Notes / DO NOT

- One option is to cap the font by the window height, as `SHORT_FONT` in `src/game/ui/SoundCaption.ts` does.
- Do not change the Privacy link itself (shell code, not listed here).
