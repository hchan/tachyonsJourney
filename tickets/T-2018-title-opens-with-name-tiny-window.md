---
id: T-2018
title: The title keeps the game's name in view when it opens in a very small window with large text
kind: bug
status: draft
chapter: all
parent: T-1933
priority: low
size: S
model: sonnet
depends: []
files: [src/game/scenes/TitleScene.ts, src/game/scenes/TitleScene.test.ts]
---

## Goal
At 480x270 with text size above normal, the title focuses Continue (or New game) and the browser scrolls to it, taking "Tachyon's Journey" out of view. Measured in T-1991, share of the name visible on opening: large 63% before T-1991 and 15% after, huge 0% and 1%, max 0% and 0%.

## Acceptance
- [ ] At 480x270 the title opens with the name in view and the focused button usable, at every text size.
- [ ] A test that fails without the change.

## Notes / DO NOT
- Name, "Early preview" and one button are taller than the space under the caption's line at these sizes, so spacing alone will not do it.
- DO NOT let a sound caption cover the name or a button (T-1991).
