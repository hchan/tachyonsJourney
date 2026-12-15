---
id: T-1328
title: EndingChoiceScene follows the resolved reduced-motion setting
kind: code
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/scenes/EndingChoiceScene.ts, src/game/scenes/EndingChoiceScene.test.ts]
---
## Goal
Director passes only save.settings.reducedMotion, so an OS reduced-motion preference is ignored and ask() reuses that value for later questions. Read the registry value through src/game/reducedMotionRead.ts, falling back to data.reducedMotion, and follow mid-scene changes as StoryScene does. Failing test first: OS reduced with setting false gives the panel true; a registry change before the second question reaches the new panel; restart twice leaves 1 registry listener, shutdown leaves 0. Do not edit Director.ts. Run code-reviewer.
