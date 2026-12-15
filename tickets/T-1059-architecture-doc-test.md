---
id: T-1059
title: Guard ARCHITECTURE.md scene table and constants
kind: test
chapter: none
parent: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [src/game/architectureDoc.test.ts, docs/ARCHITECTURE.md]
---
## Goal
Add a doc-guard test (style of src/game/learnDoc.test.ts). Each SceneKey value in src/game/scenes/keys.ts appears exactly once in the scene table Key column of docs/ARCHITECTURE.md (today the table lists 9 of 23; fix the doc). FAILS_BEFORE_SKIP in the doc matches src/core/contracts.ts, the save key matches SAVE_KEY, 1280x720 matches src/main.ts (read as text), and each core file the Layers row names exists. Include a mutated-copy self-test. Fails first on today's doc.
