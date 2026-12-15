---
id: T-1051
title: Test qa/resolutions.md against the size list
kind: test
chapter: none
parent: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [tools/qa/resolutions-doc.test.ts]
---
## Goal
docs/qa/resolutions.md says 13 sizes with size@DPR rows; they must match the list in tools/qa/resolutions.ts. node --test already runs tools/qa/*.test.ts; confirm it does, else put the test where it runs.

Verify first that the gap still exists on master; if it does not, make no commit and report that. Acceptance: the new test fails first against today's state (or a mutated copy), then passes.
