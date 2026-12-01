---
id: T-new
title: "A failed set-piece chunk skips ahead instead of starting the mini-game placeholder"
kind: code
status: draft
chapter: none
size: S
model: sonnet
depends: [T-0370]
files: [src/game/scenes/lazyScenes.ts, src/game/scenes/lazyScenes.test.ts, src/main.ts]
---
## Goal
`lazySceneRunner` uses one `fallbackKey` (the placeholder mini-game) when a lazy chunk fails to load. That suits mini-games, but the Wormhole set piece (T-0370) is lazy too, and its start data is a `StepSceneData` with `onDone`, not mini-game data.
- A failed set-piece chunk calls the step's `onDone` so the story moves on, with no placeholder shown.
- Mini-game fallback behaviour is unchanged.

## Acceptance
- [ ] Test (fail first): a failing Wormhole import calls `onDone` once and never starts the fallback scene.
- [ ] `corepack pnpm gate` passes.
