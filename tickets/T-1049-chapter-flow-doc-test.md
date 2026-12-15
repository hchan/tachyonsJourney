---
id: T-1049
title: Test CHAPTER-FLOW.md step table against the step kinds
kind: test
chapter: none
parent: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/chapterFlowDoc.test.ts]
---
## Goal
The first column of the step table in docs/CHAPTER-FLOW.md must equal the step kinds in src/story/types.ts (read as text or via an exhaustive typed list; do NOT edit types.ts), and each scene the doc names must exist under src/game/scenes.

Verify first that the gap still exists on master; if it does not, make no commit and report that. Acceptance: the new test fails first against today's state (or a mutated copy), then passes.
