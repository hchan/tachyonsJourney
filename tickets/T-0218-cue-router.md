---
id: T-0218
title: Route cue events and UI clicks to the synth
kind: feature
status: ready
chapter: none
parent: none
size: S
model: sonnet
depends: [T-0152, T-0217]
files: [src/game/audio/cueRouter.ts, src/game/audio/cueRouter.test.ts, src/game/audio/connectSynth.ts]
---
## Goal
Audio plan: Opus, 2026-11-30. Pure data in src/core/audio; Phaser/DOM glue in src/game/audio. Scenes never touch the synth; mini-games never call the Director. MASTER_CAP 0.25. No network.
Turn `game.events` SOUND_CUE_EVENT into `synth.cue(cueById(id), {reduced})` (reduced from the registry; picks the softer recipe, never blocks). One delegated document `click` listener for button, [role=button] and checkbox inputs plays `click`, at most once per 60 ms. connectSynth.ts is single-writer: nothing else edits it while this runs.

## Acceptance
- [ ] Tests: unknown ids ignored; both listeners removed on destroy; rate limit holds.
- [ ] `corepack pnpm gate` green.
