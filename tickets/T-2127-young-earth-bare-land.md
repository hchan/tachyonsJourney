---
id: T-2127
title: Chapter 7's young Earth has bare rocky land, not green continents
kind: bug
status: ready
chapter: ch07
parent: T-1933
priority: normal
size: S
model: sonnet
depends: []
files: [src/three/assets/propLooks.ts, src/three/assets/propLooks.test.ts, src/game/minigames/zone/ZoneBandGame.ts, src/game/minigames/zone/ZoneBandGame.test.ts]
---

## Goal

Chapter 7 says of Earth "Life was not here yet", but Earth is drawn with green land, which reads as
plants. Land plants came only about 470 million years ago. Draw a young Earth instead: blue sea,
white clouds and bare brown-grey rock, in the story picture and in the mini-game.

## Acceptance

- [ ] The `earth` prop (`propLooks.ts`) has no green, no tan deserts and no white polar caps. Its land is bare brown-grey rock with a little soft light and dark variation. Sea, clouds, shading and halo stay.
- [ ] The outlines of the land stay as they are: a simplification that helps children recognise Earth.
- [ ] `paintPlanet(g, true)` and the high contrast Earth in `ZoneBandGame.ts` use the same family of brown-grey for land, and no green.
- [ ] `paintPlanet(g, false)` (chapter 5's planet) draws exactly what it drew before.
- [ ] Tests fail before the change and pass after: no vertex of the `earth` prop is greener than it is both red and blue, no polar cap, and the mini-game's Earth has no green dot.
- [ ] Before and after pictures of `ch07.intro`, `ch07.settled` and the ch07 mini-game (normal and high contrast) show land that is easy to see against the sea.

## Notes / DO NOT

- Do not show lava, craters or a red planet: the picture stays friendly.
- Do not change story text, science tags, hit areas, sizes, the Moon, `StringGame.ts`, `PlanetStage.ts` or `goldilocks-planet`.
- Do not add textures or meshes.
