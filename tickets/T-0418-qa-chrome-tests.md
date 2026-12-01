---
id: T-0418
title: Node tests for the QA Chrome launcher and the GL count probe
kind: test
status: ready
chapter: none
size: M
model: sonnet
depends: []
files: [tools/qa/chrome.ts, tools/qa/chrome.test.ts, tools/qa/probes/glCount.ts, tools/qa/glCount.test.ts]
---

## Goal

`tools/qa/chrome.ts` and `tools/qa/probes/glCount.ts` have no tests. Add tests with a fake spawn (cleanup on exit, crash and signal; only its own child is killed) and for the counting logic. Test files sit in `tools/qa/` itself (subfolders are not collected). Small refactors to make them testable are fine. Never launch a real Chrome in a test. Do NOT run Prettier outside these files.

## Acceptance

- `corepack pnpm test` runs both new test files. `corepack pnpm gate` exits 0.
