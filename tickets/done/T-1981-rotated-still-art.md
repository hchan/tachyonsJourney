---
id: T-1981
title: Check that turned still pictures are drawn whole
kind: spike
status: done
chapter: all
parent: T-1933
priority: low
size: S
model: sonnet
depends: []
files: [src/game/minigames/stillArt.ts, src/game/minigames/zone/ZoneBandGame.ts]
---

## Goal

While building T-1947, small baked pictures (`stillArt`) that were turned with `setRotation` showed with parts cut off under headless software WebGL. The ratio mixer now paints its arrows already turned. The zone game still turns its star glow (`ZoneBandGame.placeArt`). Find out whether this also happens there and on a real GPU, and fix it if it does.

## Acceptance

- [x] Screenshots of a turned still picture at several angles, in software drawing and on a real GPU, with a short note of what was seen.
- [ ] If parts are cut off: a fix, with a test that fails without it.

## Notes / DO NOT

- Not yet checked on a real GPU, and the zone glow itself has not been looked at for this.

## Results

Checked 2026-12-27 in headless Chrome, in software drawing (SwiftShader) and on a Mac graphics chip (Apple M4 Pro, ANGLE Metal). No code change was made, so the second acceptance item does not apply.

- The pictures the games turn today are whole in both: the zone star glow (ch05 and ch07 games, nine angles, 1280x720 and 640x360) and the spin pair faces (ch01, up to 18 degrees).
- In software drawing only, some test pictures turned with `setRotation` lose square-edged chunks at some angles: a ratio arrow changed to use `setRotation`, and on a bare page a 44x36 arrow and a solid square. The same pictures are whole on the graphics chip.
- The cause was not found. A tight box does not explain it: a 46x46 arrow with spare margin was still cut in the ch09 game, but whole on the bare page. A picture that is whole today could be cut after it is moved or resized.
- Advice: paint turned shapes already turned, as the ratio game does, instead of calling `setRotation` on a baked picture.
- Not checked: other graphics cards, computers or browsers; turned pictures not made by `stillArt`; the star glow while it breathes in the game (it was held still).
