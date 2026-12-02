---
id: T-0776
title: StoryScene memory test returns renderer.info.memory to baseline for every chapter
kind: task
status: ready
chapter: all
parent: none
priority: high
size: S
model: sonnet
depends: []
files: [src/game/scenes/StoryScene.memory.test.ts]
---
## Goal
StoryScene mounts a real `ChapterStage` through `storyStage.ts`, but no test runs it against a memory-counting renderer. Title, Ending and Planet each have a `*.memory.test.ts`. Story does not: `storyStage.test.ts` mocks `ChapterStage`, and `StoryScene.test.ts` mocks `mountStoryStage`. CLAUDE.md says tests assert that leaving a chapter frees its memory.
## Acceptance
- [ ] New `StoryScene.memory.test.ts` copies the `MemoryRenderer`/`TestView`/`SceneEvents` fakes from `EndingScene.memory.test.ts`. For every chapter in `CHAPTERS` it runs create, poststep, shutdown twice, then expects `info.memory` to equal the baseline.
- [ ] A shutdown that lands while the host is still pending creates no stage.
- [ ] Mutation check: comment out `stage.dispose()` in `storyStage.ts` and the test goes red. Restore it.
## Notes / DO NOT
Test only. Do not edit `storyStage.ts`, `StoryScene.ts` or `ThreeHost.ts`. If the test finds a real leak, stop and file `T-new-*`.
