---
id: T-2088
title: The title heading follows Plain font as soon as it is ticked
kind: bug
status: draft
chapter: none
parent: T-1933
priority: normal
size: S
model: sonnet
depends: [T-2065, T-2083]
files: [src/game/scenes/TitleScene.ts, src/game/scenes/TitleScene.test.ts]
---

## Goal

Ticking "Plain font" in the title screen's Settings leaves the "Tachyon's Journey" heading in the serif font until
the title is built again. The heading takes `displayFontStack()` once, when it is made. This was so before T-2065.

Seen in headless Chrome at 1280x720: tick "Plain font", press Done, and the heading is still drawn in Georgia. With
the setting already saved, it is drawn in Verdana.

## Acceptance

- [ ] A test that fails without the change: the heading's font follows the setting both ways without a rebuild
      (for example by using `displayFontCss()`).

## Notes / DO NOT

- Do not change the heading's size, spacing or wording.
