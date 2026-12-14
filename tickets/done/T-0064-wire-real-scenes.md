---
id: T-0064
title: Wire Title, Story and Result into the registry and start the Director from Title
kind: code
status: done
chapter: all
parent: none
size: M
model: opus
depends: [T-0021, T-0022, T-0023, T-0026]
files: [src/game/scenes/registry.ts, src/main.ts, src/game/scenes/StoryScene.ts, src/game/scenes/ResultScene.ts, src/game/scenes/adapters.ts, src/game/scenes/adapters.test.ts]
---
## Goal
Make Title to ending playable. Replace the Title, Story and Result stubs in registry.ts with the real scenes. Director passes `StepSceneData` ({chapter, step, stepIndex, onDone}); StoryScene wants `{beat, onDone}` and ResultScene wants `{facts, onContinue}`: adapt (pure helper in adapters.ts, tested) so the scenes keep their own data shapes or accept the Director's. Title must start the Director when TITLE_START fires (Director API in src/game/Director.ts; registry key 'director' in main.ts). Check the PlaceholderMiniGame and Ending paths take the Director's data too.

## Acceptance
- [ ] No stubScene left for Title, Story, Result.
- [ ] A test drives the adapters with a story step and a facts step.
- [ ] `corepack pnpm gate` passes.
