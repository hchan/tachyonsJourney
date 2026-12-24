---
id: T-1782
title: Type the wormhole cues as playable cues
kind: task
status: draft
chapter: ch12
parent: none
priority: low
size: S
model: haiku
depends: []
files: [src/game/audio/SynthHost.ts, src/game/audio/cueRouter.ts, src/core/audio/cueEvents.ts]
---
## Goal
T-1768 could not edit `SynthHost.ts`, so `cueRouter` casts the wormhole recipe to `PlayableCue`.

- Add `WormholeCueRecipe` to `PlayableCue` and remove the cast and its comment in `cueRouter`.
- Update the `SOUND_CUE_STOP_EVENT` comment in `cueEvents.ts`: the stop event fades the wormhole cues too, not only the Big Bang's.

## Acceptance
- No cast on the wormhole recipe; `corepack pnpm typecheck` and the router tests are green.
