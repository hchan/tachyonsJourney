---
id: T-0239
title: QA runner: fresh build, cleanup on signals, no hang on Chrome crash
kind: bug
status: ready
chapter: none
size: S
model: sonnet
depends: [T-0221]
files: [tools/qa/run.ts, tools/qa/cdp.ts, tools/qa/chrome.ts, tools/qa/cdp.test.ts]
---

## Goal
Review of 81824c9: (1) run.ts:98 rebuilds dist only when dist/index.html is missing, so smoke tests a stale build; always build (or compare mtimes) and resolve paths from the repo root. (2) SIGINT/SIGTERM before or during vite startup skip cleanup and orphan vite, Chrome and the profile; install handlers before spawning anything. (3) cdp.ts send() has no timeout and pending calls are not rejected on ws close, so a Chrome crash hangs the run. Kill only own PIDs/process groups; never pkill/killall; never touch the owner's Chrome or ports 9222/9333.

## Acceptance
- [ ] Tests: pending sends reject on close; send times out; repo-root path resolution.
- [ ] `corepack pnpm qa smoke` still exits 0.
- [ ] Gate green.
