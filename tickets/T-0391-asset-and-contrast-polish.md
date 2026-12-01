---
id: T-0391
title: Review fixes for T-0092 and T-0385 (audio typing, particle key, contrast lookup)
kind: code
status: ready
chapter: none
size: S
model: sonnet
depends: []
files:
  - src/game/assets.ts
  - src/game/minigames/fusion/FusionGame.ts
  - src/game/scenes/PreloadScene.test.ts
  - src/game/ui/contrast.test.ts
---

## Goal

Code-reviewer findings of 2026-12-01:
- `assets.ts`: `AUDIO` is typed `Readonly<Record<string, string>>`, so `AudioKey` is `never` and `AUDIO_KEYS` is dead. Either type it `Record<AudioKey, string>` or delete `AudioKey`/`AUDIO_KEYS` and their uses.
- `FusionGame.ts`: use `PARTICLE_KEY` from `src/game/ui/particleTexture.ts` instead of the string `'particle'`.
- `PreloadScene.test.ts`: fixtures still use the removed keys `music` and `particle`; use neutral keys.
- `contrast.test.ts`: the colour lookup matches `border-color`/`outline-color`, takes the first `color` in a TS file, and accepts 4–5 digit hex. Use `(?<![-\w])color`, hex of exactly 3 or 6 digits followed by `\b`, and limit the search to the text box's own style block.

Do NOT run Prettier on files outside this list.

## Acceptance

- The contrast test still checks all 9 pairs at 4.5:1 or above, and a test shows `border-color` is not picked up.
- `corepack pnpm gate` exits 0.
