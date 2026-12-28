---
id: T-2063
title: Garry turns green in his climb, and small fixes to both climbing games
kind: bug
status: ready
chapter: all
parent: T-1933
priority: normal
size: S
model: sonnet
depends: [T-2049]
files: [src/game/minigames/platformer/PlatformerGame.ts, src/game/minigames/platformer/PlatformerGame.test.ts]
---

## Goal

In chapter 3 the words say "Garry is now: Green light" on the last ledges, but he stays violet until the end. This was so
before T-2049. The stages are in `src/core/platformerLevels.ts` and `CAST_GLYPHS` already has a `garry-green` picture.
The reviews of T-2049 also left small points.

- Garry is drawn green from the ledge where the words call him green light, and stays green after the win.
- The words' margin (`ledgeReach`) still assumes the small climber, so his rim can reach about 1.5 px into it.
- In high contrast the arrows that point to the way out are missing: draw them plain white.
- The flag almost touches the top edge, and the winner hides its pole.

## Acceptance

- [ ] A failing-first test: Garry's picture changes at the green stage, also in high contrast, after falling back to a
      checkpoint, and after a restart (violet again).
- [ ] The words never touch the climber's rim, shown by a test at the tested sizes.
- [ ] No picture or texture is left after shutdown and two restarts.
- [ ] Pictures of both games at 1280x720 (start, middle, near the top, won), 640x360 and high contrast, opened and judged.

## Notes / DO NOT

- The words stay the main sign of the stage: colour never carries the meaning alone.
- No flash when he changes. Do not change the body size, jumps, ledges, wording, hit areas or focus order.
