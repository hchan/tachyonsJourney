---
id: T-1539
title: Ch09 ratio game howToPlay names the keys correctly
kind: code
chapter: ch09-smartest-man
status: ready
priority: normal
size: S
model: sonnet
parent: none
depends: [T-1535]
files: [src/story/chapters/ch09-smartest-man.ts, src/story/chapters/ch05-ch09.test.ts, src/game/minigames/ratio/RatioMixerGame.ts, src/game/minigames/ratio/RatioMixerGame.test.ts]
---
## Goal
ch09 ratio howToPlay (~l.131) describes the keys wrongly: per RatioMixerGame's key handler, M/E add and N/R take away. First confirm the real bindings in src/game/minigames/ratio/RatioMixerGame.ts (read-only). Change only the key sentence to match, e.g. "M adds dark matter, N takes one away; E adds dark energy, R takes one away." Keep the rest of the approved text.
## Acceptance
- Fails first: a data test that the howToPlay names every key the ratio game binds (M, N, E, R) with the right action.
- The gate is green. Fails-first proof only in a copy under ~/.scratch, never in place.
