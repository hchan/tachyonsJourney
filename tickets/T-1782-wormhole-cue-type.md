---
id: T-1782
title: Type the wormhole cues as playable cues
kind: task
status: ready
chapter: ch12-you-found-me
parent: none
priority: low
size: S
model: sonnet
depends: [T-1769]
files: [src/game/audio/SynthHost.ts, src/game/audio/cueRouter.ts, src/core/audio/cueEvents.ts, docs/AUDIO.md]
---
## Goal
T-1768 could not edit `SynthHost.ts`, so `cueRouter` casts the wormhole recipe to `PlayableCue`.

- Add `WormholeCueRecipe` and `ProgressNoteRecipe` (T-1769, same workaround) to `PlayableCue`. Remove both casts and their comments in `cueRouter`.
- Update the `SOUND_CUE_STOP_EVENT` comment in `cueEvents.ts`: the stop event fades the wormhole cues too, not only the Big Bang's.
- `docs/AUDIO.md`, wormhole section: it says the natural end does not emit the stop event. The Director then stops the scene, so shutdown does emit it; it cuts nothing because both cues have already finished. Say that.

## Acceptance
- No cast on the wormhole or progress-note recipe; `corepack pnpm typecheck` and the router tests are green.
