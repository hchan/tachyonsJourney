---
id: T-1790
title: Hide the wormhole backdrop's thin string behind the ch12 string game
kind: bug
status: ready
chapter: ch12-you-found-me
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1761]
files: [src/three/stages/StringStage.ts, src/three/stages/StringStage.test.ts, src/game/minigames/string/StringGame.three.test.ts]
---
## Goal
The `wormhole` backdrop draws its own thin, pale, wavy line across mid-screen. Behind the string game it crosses the 2D string the player steers and in places runs along it, so a child could take it for part of the playfield. With reduced motion on, the 2D string is flat but this line stays wavy. Seen in a headless 1280x720 screenshot while building T-1761.

`StringStage` could hide that one line in its own copy of the backdrop (the only `Line` in the group). Story steps keep the backdrop as it is. The hidden line's geometry and material are still disposed with the backdrop.

Also from the T-1761 disposal review:
- `StringStage`'s constructor disposes what it has already made if a later step in it throws. Today the shared orb geometry's reference count would stay raised.
- `StringGame.three.test.ts`: the restart test draws in every run and checks memory is back at baseline after the last shutdown.
- `StringGame.three.test.ts`: with no WebGL2, no stage mounts and the 2D game still plays.

## Acceptance
- [ ] A test that fails without the change: the backdrop inside `StringStage` shows no line, and memory still returns to baseline on dispose.
- [ ] A test that fails without the change: a throw partway through the constructor leaves memory at baseline.
- [ ] The two `StringGame.three.test.ts` cases above.
- [ ] Main session, after landing: a headless screenshot of the ch12 string game shows one string across the middle.
