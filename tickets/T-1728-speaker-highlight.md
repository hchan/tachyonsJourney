---
id: T-1728
title: The cast orb who is speaking glows on stage
kind: feature
status: ready
chapter: all
parent: none
priority: normal
size: M
model: sonnet
depends: []
files: [src/three/cast/CastOrb.ts, src/three/cast/CastOrb.test.ts, src/three/stages/ChapterStage.ts, src/three/stages/ChapterStage.test.ts, src/game/scenes/storyStage.ts, src/game/scenes/storyStage.test.ts, src/game/scenes/StoryScene.ts, src/game/scenes/StoryScene.test.ts]
---
## Goal
In story beats, kids cannot tell which orb is talking. When a line's `speaker` has an orb on stage, that orb gets brighter and gently grows (about 1.15x scale, tweened over 200 ms); the others go back to normal. With reduced motion, only brightness changes, no scale.

## Acceptance
- [ ] Fails first: `CastOrb.setSpeaking(true|false)` changes brightness (and scale only when motion is allowed); `ChapterStage.highlightSpeaker(id | null)` sets exactly one orb speaking; StoryScene calls it on each line and with null on shutdown.
- [ ] Time-based (tween or elapsed time), no per-frame increments; no new GPU resources. Disposal and memory tests stay green.
- [ ] Gate: pc-secrets, test, typecheck, lint, depcruise.

## Notes / DO NOT
- Narrator and off-stage speakers highlight nobody. three-disposal-reviewer runs after landing.
