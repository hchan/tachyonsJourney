---
id: T-1201
title: Scene memory tests also count leaked materials
kind: test
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [src/game/scenes/StoryScene.memory.test.ts, src/game/scenes/TitleScene.memory.test.ts, src/game/scenes/EndingScene.memory.test.ts]
---
## Goal
These tests compare geometry and texture counts only, so a leaked ShaderMaterial (the cast orbs) after a scene exit goes unnoticed. Also assert renderer.materials === 0 after each exit (the materials getter exists from T-1174). Red first: temporarily skip one orb material dispose and show the test fail, then restore. Run three-disposal-reviewer after.
