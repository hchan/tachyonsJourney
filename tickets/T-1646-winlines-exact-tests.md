---
id: T-1646
title: Make winLineFor tests exact
kind: task
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/story/winLines.test.ts]
---
## Goal
winLineFor(-3) is only checked to be non-empty. Assert exact results written with WIN_LINES.length: -3 gives WIN_LINES[3 % length], Infinity gives WIN_LINES[0], 2.9 gives WIN_LINES[2], -0 gives WIN_LINES[0]. Check these against the source first and report if the source behaves differently.

## Acceptance
- Exact toBe checks that survive adding a line. Only the test file changes. Run whole-folder vitest src/story. Gate green.
