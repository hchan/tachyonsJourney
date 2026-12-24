---
id: T-1842
title: The Goldilocks zone game has room for its text and picture in a short window
kind: bug
status: ready
chapter: none
parent: none
priority: low
size: S
model: sonnet
depends: [T-1827]
files: [src/game/minigames/zone/ZoneBandGame.ts, src/game/minigames/zone/ZoneBandGame.test.ts]
---

## Goal

Seen in screenshots at 640x360 (200 percent browser zoom) while building T-1827, in both `ch05.game` and `ch07.game`.

- At normal text size the how-to and the status line lie over the planet and the band. This was so before T-1827, which left the normal-size layout as it was.
- At the largest text size the intro and how-to scroll in a window about one line high. It scrolls with the wheel and the arrow keys (touch was not tried), but it is hard to read.

## Acceptance

- [ ] A test that fails without the change.
- [ ] At 640x360 with normal text, no text covers the planet or the band.
- [ ] At 640x360 with the largest text, at least two lines of the how-to show at once.
- [ ] `corepack pnpm check:post-merge` is green.
