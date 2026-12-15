---
id: T-1097
title: Move remaining reducedMotion key copies onto the shared constant
kind: task
chapter: none
parent: T-1089
status: ready
priority: low
size: M
model: sonnet
depends: [T-1089]
files: [src/game/shell.ts, src/game/scenes/StoryScene.ts, src/game/minigames/MiniGameScene.ts, src/game/audio/cueRouter.ts, src/main.ts, src/game/audio/connectSynth.ts, src/game/minigames/winSparkle.ts]
---
## Goal
Source still holds copies of the 'reducedMotion' key: shell.ts:15, StoryScene.ts:13 (STORY_REDUCED_MOTION_KEY), MiniGameScene.ts:10, cueRouter.ts:12, main.ts:87 and connectSynth.ts:86 (bare literals), and the changedata event in winSparkle.ts. Import REDUCED_MOTION_REGISTRY_KEY from src/game/reducedMotionRead.ts (it has no imports, so no cycle and no Phaser in node tests) and use it everywhere; keep existing exported constant names as re-exports if other files import them. Behaviour unchanged. Optional: point the stale docstring on the re-exports in TitleScene and BigBangScene at the helper. Do not run next to a ticket editing StoryScene.ts or main.ts. Acceptance: gate green; grep for the bare 'reducedMotion' literal in src (excluding tests and the helper) finds none.
