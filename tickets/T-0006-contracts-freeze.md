---
id: T-0006
title: Contracts and skeleton freeze (shared types, Director stub, scene stubs)
kind: feature
status: ready
chapter: all
parent: none
size: M
model: opus
depends: [T-0005]
files: [src/story/types.ts, src/core/contracts.ts, src/story/chapters/index.ts, src/story/chapters/ch*.ts, src/game/scenes/keys.ts, src/game/scenes/registry.ts, src/game/Director.ts]
---
## Goal
Define ChapterId, StepRef (story|setpiece|minigame|facts), Chapter, StoryLine, FactCard with tag, EndingId (5 values), MiniGameInit/MiniGameResult, versioned SaveState. Create compiling stubs for every Phase 1 scene and a typed placeholder file per chapter id (ch10 included) so later tickets only fill files. Owner reviews types.ts: it is the costliest file to change later.

## Acceptance
- [ ] `corepack pnpm gate` passes; `dev` boots to a stub Title.
