---
id: T-1353
title: StoryScene star fallback scene tests and review fixes
kind: bug
chapter: none
status: ready
priority: high
size: M
model: sonnet
depends: []
files: [src/game/scenes/StoryScene.ts, src/game/scenes/StoryScene.test.ts, src/game/scenes/storyStage.ts, src/game/scenes/storyStage.test.ts, src/three/ThreeHost.contextEvents.test.ts]
---
## Goal
Code and disposal review of T-1352. Tests first; each must fail before its fix.
1. StoryScene.test.ts: scene tests for the fallback. Fire a context loss, advance 2 s, assert the fade tween durations (800 ms, 300 ms with reduced motion), no twinkle when reduced, shutdown leaves no host listener and no pending delayedCall, and restart twice leaves host.contextListeners.size at 0.
2. StoryScene.ts ~169: use starFallbackFade().twinkle instead of the scene own !reduced check.
3. StoryScene.ts: destroy this.veil before reassigning it; make the veil and stars follow a scale resize (remove the listener on shutdown); cast this.game to GameLike, not never.
4. storyStage.ts ~95-112: extract the duplicated timer start into a local arm().
5. Move the watchContextLoss and starFallbackFade tests from src/three/ThreeHost.contextEvents.test.ts to src/game/scenes/storyStage.test.ts (src/three must not import from src/game); keep the ThreeHost listener-set tests in place.
Run three-disposal-reviewer after landing (main session).
