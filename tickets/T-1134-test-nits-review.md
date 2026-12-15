---
id: T-1134
title: Tighten four weak tests from the review
kind: task
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/core/chapterOpeningAll.test.ts, src/game/scenes/StoryScene.test.ts, src/game/ui/panels.a11y.contract.test.ts, src/core/audio/cueEvents.test.ts]
---
## Goal
From the code-reviewer pass on earlier test-only landings. Test-only; no production edits.
1. chapterOpeningAll.test.ts: the "earliest event" test re-implements the production reduce. Assert literal dates for one or two known chapters instead. Keep the OUT_OF_ORDER pin as it is (owner story question) but add a comment that fixing ch07/ch11 dates turns it red on purpose.
2. StoryScene.test.ts (T-1104, "so it can take focus"): assert the focus call on the box stub, or retitle to what it checks.
3. panels.a11y.contract.test.ts (T-1101): the broken-panel test only checks the fake document's count. Extract the listener-count into a helper and assert the detector flags brokenPanel.
4. cueEvents.test.ts: drop the redundant "distinct" test.
Acceptance: each changed test fails when the thing it names is broken; gate green.
