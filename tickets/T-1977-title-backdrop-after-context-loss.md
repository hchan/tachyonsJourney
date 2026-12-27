---
id: T-1977
title: Title shows its star field when the 3D context is lost
kind: bug
status: draft
chapter: all
parent: T-1933
priority: low
size: S
model: sonnet
depends: [T-1972]
files: [src/game/scenes/TitleScene.ts, src/game/scenes/TitleScene.test.ts]
---

## Goal
Since T-1972 a WebGL2 "yes" is remembered. If the 3D context is lost and the browser also refuses a new one, the title skips its star field and mounts the planet on the hidden 3D canvas, so the backdrop is empty until the context is restored. Story scenes already fall back after 2 s. Found by reading the code in the T-1972 leak review; not reproduced.

## Acceptance
- [ ] Opening the title while the shared 3D host's context is lost shows the star field.
- [ ] The planet can still show once the context is back, and nothing is left behind on shutdown.
- [ ] A test that fails without the change.

## Notes / DO NOT
- The review suggests also checking `peekThreeHost(game)?.isContextLost` in `mountBackdrop()`.
