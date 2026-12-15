---
id: T-1047
title: Test NO-GAME-OVER.md against the code
kind: test
chapter: none
parent: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/noGameOverDoc.test.ts]
---
## Goal
docs/NO-GAME-OVER.md states FAILS_BEFORE_SKIP = 2 and names skipOffered, MiniGameFlow, buildAttemptPanel, panelState, writeSave, loadSave, clearSave. Test checks the number against src/core/contracts.ts and that each name is exported from the file the doc gives. Fix the doc only if real drift shows (then add it to files by asking the main session).

Verify first that the gap still exists on master; if it does not, make no commit and report that. Acceptance: the new test fails first against today's state (or a mutated copy), then passes.
