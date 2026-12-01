---
id: T-0489
title: Tests for BootScene and storyStage
kind: task
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/scenes/BootScene.test.ts, src/game/scenes/storyStage.test.ts]
---
## Goal
These are the only scene modules with no test. For BootScene, check that `create()` starts Preload and nothing else. For storyStage, cover `StoryStageRequest` handling: which stage it picks per chapter art, the fallback when a chapter has no art, and that it leaves no listeners or state behind after shutdown. Do not edit either source file. Read the Phaser 4 scenes SKILL.md first.
## Acceptance
- [ ] Each test fails if the module under test is stubbed out.
- [ ] `corepack pnpm gate` exits 0.
