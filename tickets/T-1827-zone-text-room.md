---
id: T-1827
title: The Goldilocks zone text leaves the planet and band in view at large text
kind: bug
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1811]
files: [src/game/minigames/zone/ZoneBandGame.ts, src/game/minigames/zone/ZoneBandGame.test.ts]
---
## Goal
Seen in screenshots while building T-1811 (both games of the zone scene, `ch05.game` and `ch07.game`).

- At the largest text size (1280x720, 1024x768, 960x540, 1920x1080) the text is clear of the buttons, the captions and the mission line, but it lies over the planet and the band, which the player has to watch.
- At 640x360 (200 percent browser zoom) with the largest text there is no room for all the text: the how-to runs under the bottom buttons and off the window. The `ch07.game` status line ("Too hot! Move away from the star.") is off the window; before T-1811 it showed, partly covered, behind the strength count. It is still announced.

`qa textmax` does not report either point, so check by screenshot.

## Acceptance
- [ ] A test that fails without the change.
- [ ] At the largest text, 1280x720 and 1024x768, no text covers the planet or the band.
- [ ] At 640x360 with the largest text, the status line can be read and is not over other text or buttons.
- [ ] `corepack pnpm check:post-merge` is green.
