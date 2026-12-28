---
id: T-2058
title: The Privacy link covers the end of the Big Bang caption in very small windows
kind: bug
status: draft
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

## Acceptance

- [ ] At 480x270, 640x360 and 1280x720 with the largest text the whole caption is clear of the Privacy link.
- [ ] The caption still keeps clear of the Skip and Menu buttons and of Tachyon as far as it did.

## Notes / DO NOT

- Do not change the Privacy link itself (shell code, not listed here).
