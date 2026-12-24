---
id: T-1790
title: Hide the wormhole backdrop's thin string behind the ch12 string game
kind: bug
status: draft
chapter: ch12-you-found-me
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1761]
files: [src/three/stages/StringStage.ts, src/three/stages/StringStage.test.ts]
---
## Goal
The `wormhole` backdrop draws its own thin, pale, wavy line across mid-screen. Behind the string game it crosses the 2D string the player steers and in places runs along it, so a child could take it for part of the playfield. With reduced motion on, the 2D string is flat but this line stays wavy. Seen in a headless 1280x720 screenshot while building T-1761.

`StringStage` could hide that one line in its own copy of the backdrop (the only `Line` in the group). Story steps keep the backdrop as it is.

## Acceptance
- [ ] A test that fails without the change: the backdrop inside `StringStage` shows no line, and memory still returns to baseline on dispose.
- [ ] A headless screenshot of the ch12 string game shows one string across the middle.
