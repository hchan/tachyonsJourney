---
id: T-1641
title: StoryScene should use the shared reduced-motion reader
kind: task
status: ready
chapter: none
parent: none
priority: low
size: S
model: sonnet
depends: []
files: [src/game/scenes/StoryScene.ts, src/game/reducedMotionRead.test.ts]
---
## Goal
StoryScene (about lines 239-246) has its own copy of readReducedMotion from src/game/reducedMotionRead.ts. Remove the copy and call the shared reader.

## Acceptance
- Fails first: a source test that bans matchMedia('(prefers-reduced-motion' in src/game/scenes/*.ts; red on StoryScene now. If TitleScene, BigBangScene or WormholeScene also match, STOP and report them rather than editing them. Gate green.
