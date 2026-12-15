---
id: T-1060
title: Guard TESTING.md runner claims
kind: test
chapter: none
parent: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [tools/ci/testing-doc.test.ts, docs/TESTING.md]
---
## Goal
Add a node:test doc guard. The node --test globs in docs/TESTING.md equal package.json scripts.test; src/**/*.test.ts equals the vite.config.ts include; the stale 'Known gap ... it.todo' sentence is removed and the test fails when the doc claims a todo that allGames.contract.test.ts does not contain; '120 s' equals stuckMs/1000 in tools/qa/suites/playthrough.ts. Leave GPU/PC sections alone. Fails first on the todo sentence.
