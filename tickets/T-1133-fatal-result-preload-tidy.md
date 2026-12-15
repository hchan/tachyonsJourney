---
id: T-1133
title: FatalMessage dead button, ResultScene null focus, PreloadScene test stubs
kind: task
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/ui/FatalMessage.ts, src/game/ui/FatalMessage.test.ts, src/game/scenes/ResultScene.ts, src/game/scenes/ResultScene.test.ts, src/game/scenes/PreloadScene.test.ts]
---
## Goal
From the review. (1) FatalMessage: once fired is set the Try again button never works again; if reload does nothing the child is stuck (no-dead-end rule). Reset fired after a short timeout or a failed reload; clear it on teardown; rename the repeat test to say it checks preventDefault only. (2) ResultScene focusLost must treat activeElement null as ours; add the negative test (focus on an outside element is left alone). (3) PreloadScene run-token tests: stub document.fonts.add and move vi.unstubAllGlobals into afterEach. Acceptance: tests fail first where they change behaviour.
