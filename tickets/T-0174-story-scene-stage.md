---
id: T-0174
title: Mount ChapterStage in StoryScene, prefetch, DOM loading status
kind: feature
status: dropped
chapter: all
parent: T-0043
size: M
model: sonnet
depends: [T-0173]
files: [src/game/scenes/StoryScene.ts, src/game/scenes/StoryScene.test.ts, src/game/ui/LoadingStatus.ts, src/game/ui/LoadingStatus.test.ts, src/game/scenes/artPrefetch.ts]
---
## Goal
Scene picks its stage from chapter.art; Director.ts untouched. Chapter start prefetches GLBs into the HTTP cache (own site only). DOM <p role=status aria-live=polite> 'Loading the stars...' only after 400 ms, follows text size, removed on shutdown, never blocks input.

## Acceptance
- [ ] Status appears only after 400 ms and is gone after shutdown; two restarts register nothing twice.
- [ ] Tests fail with the module removed. corepack pnpm gate green.

## Closed (T-0831, 2026-12-01)
Dropped: depends on T-0173 (ChapterStage), which was dropped.
