---
id: T-2068
title: Win sparkles, stars and trailer dust sit in the right place on larger screens
kind: bug
status: ready
chapter: all
parent: T-1933
priority: high
size: M
model: sonnet
depends: [T-2048]
files: [src/game/minigames/redshift/RedshiftGame.ts, src/game/minigames/redshift/RedshiftGame.test.ts, src/game/minigames/colourpick/ColourPickGame.ts, src/game/minigames/colourpick/ColourPickGame.test.ts, src/game/minigames/kitchen/StarKitchenGame.ts, src/game/minigames/kitchen/StarKitchenGame.test.ts, src/game/scenes/StoryScene.ts, src/game/scenes/StoryScene.test.ts, src/game/scenes/TitleScene.ts, src/game/scenes/TitleScene.test.ts, src/game/scenes/setpieces/TrailerScene.ts, src/game/scenes/setpieces/TrailerScene.test.ts, src/game/designSpace.contract.test.ts]
---

## Goal

`src/game/renderScale.ts` makes the buffer 1280k x 720k while the camera shows a 1280x720 world, so `this.scale.width` and
`this.scale.height` are buffer sizes. Code that places things with them is wrong when k is above 1 (a large window or a
sharp screen). T-2042 and T-2043 fix the two set pieces. The rest, found by reading and not yet seen in a browser:

- Redshift, colour pick and star kitchen: the win sparkle lands towards the bottom right (at k = 2, in the corner).
- `StoryScene` and `TitleScene`: the stand-in stars spread over a larger area, so fewer are on screen.
- `TrailerScene`: the dust spreads the same way.

Use `DESIGN_WIDTH` and `DESIGN_HEIGHT` from `src/core/design`.

## Acceptance

- [ ] A test per file with a 2560x1440 scale that fails first.
- [ ] A contract test scans the non-test files in `src/game` and fails on reading a width or height from the scene's `scale`,
      `renderScale.ts` excepted.
- [ ] Pictures at 1280x720 with device scale 2: a win in each of the three games, before and after, opened by the builder.
- [ ] Resize handling that no longer does anything is removed, along with its listeners.

## Notes / DO NOT

- Do not change `renderScale.ts`, wording, rules or layout. Do not loosen an assertion.

## Replaces T-2054

T-2054 was reverted: its new guard, `designSpace.contract.test.ts`, flagged `scale.displaySize` in `DodgeGame.ts`, which
landed after that branch started. `rimWidth()` there reads the size on screen to keep a line thick enough to see; it places
nothing, so it is right as it is.

- [ ] Bring over T-2054's own files from commit `2a7f9be5` (not a merge of the old branch).
- [ ] The guard allows exactly that one read, by file and text, with the reason. Any other size read still fails, also in
      `DodgeGame.ts`.
