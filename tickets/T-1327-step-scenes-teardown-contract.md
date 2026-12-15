---
id: T-1327
title: teardown contract test for the step scenes
kind: test
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/scenes/scenes.teardown.contract.test.ts]
---
## Goal
One test that treats ResultScene, EndingChoiceScene, StoryScene and TitleScene the same way, reusing src/game/testing/fakeSceneManager.ts without editing it. For each: create three times (restart twice), then shutdown; afterwards the shutdown listener count, registry changedata-reducedMotion listeners, timed events, tweens, document key listeners and ui-root children all equal their values before create. A self-check scene that leaks one delayedCall must make the test fail. If a fake cannot expose a count, say so in the report rather than editing it. Test only.
