---
id: T-0427
title: Mount ChapterStage in StoryScene (narrow T-0174)
kind: feature
status: ready
chapter: all
size: S
model: sonnet
depends: []
files: [src/game/scenes/StoryScene.ts, src/game/scenes/StoryScene.test.ts, src/game/scenes/storyStage.ts, tickets/T-0174-story-scene-stage.md]
---

## Goal

Show the chapter's 3D stage behind story beats. Copy the `mountBackdrop` pattern of `src/game/scenes/TitleScene.ts` (about lines 437-500): WebGL2 check, scene-restart guard, Phaser star field only as the fallback. `StoryScene.ts:32` paints an opaque background that hides the 3D canvas: paint it only on fallback.

- `storyStage.ts`: lazy `import()` of `ChapterStage` so the entry chunk stays within budget; build it from `chapter.art` when present (no art: today's look).
- Each StoryScene restart shuts down and rebuilds the stage via `mountForScene`; nothing registers twice.
- Leave out prefetch and loading status. Set `tickets/T-0174-story-scene-stage.md` to `dropped` with the line "Narrowed into T-0427 (2026-12-01); prefetch and loading status wait for real model files."

Do NOT run Prettier outside these files. No dependency changes. Run `corepack pnpm gate`. Then three-disposal-reviewer runs.

## Acceptance

- Two restarts register nothing twice; opaque background only on fallback; `corepack pnpm size` passes. Gate exits 0.
