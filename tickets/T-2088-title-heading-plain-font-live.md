---
id: T-2088
title: The title heading follows Plain font as soon as it is ticked
kind: bug
status: ready
chapter: none
parent: T-1933
priority: normal
size: S
model: sonnet
depends: [T-2065, T-2083]
files: [src/game/scenes/TitleScene.ts, src/game/scenes/TitleScene.test.ts, src/game/ui/modalOpen.ts, index.html]
---

## Goal

Ticking "Plain font" in the title screen's Settings leaves the "Tachyon's Journey" heading in the serif font until
the title is built again. The heading takes `displayFontStack()` once, when it is made. This was so before T-2065.

Seen in headless Chrome at 1280x720: tick "Plain font", press Done, and the heading is still drawn in Georgia. With
the setting already saved, it is drawn in Verdana.

## Acceptance

- [ ] A test that fails without the change: the heading's font follows the setting both ways without a rebuild
      (for example by using `displayFontCss()`).
- [ ] From the T-2083 reviews: in the title controller's `dispose()`, `unshield()` runs even if `closeOpen()` throws, and
      `dispose()` runs even if the scene's `unmount` throws (tests for both).
- [ ] The Title's fake elements have `removeAttribute`, and the check for it before `shieldDialogs` is gone.
- [ ] The comments about the dialog shield in `modalOpen.ts` and `index.html` say it is up on the Title too, not only in
      mini-games. Comments only in those two files.

## Notes / DO NOT

- Do not change the heading's size, spacing or wording.
