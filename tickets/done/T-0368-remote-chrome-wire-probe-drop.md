---
id: T-0368
title: "QA remote launcher: wait for the forward port, and report when the PC sessions die"
kind: code
status: done
chapter: none
parent: T-0365
size: S
model: sonnet
depends: [T-0365, T-0366, T-0367]
files: [tools/qa/remote-chrome.ts, tools/qa/remote-chrome.test.ts, tickets/done/T-0368-remote-chrome-wire-probe-drop.md]
---
## Goal
T-0366 and T-0367 added hooks that remote-chrome.ts doesn't use yet:
1. Pass `probePort: <local CDP forward port>` (T-0366) when opening the forwards-only session, so ready means the port answers.
2. Give `RemoteChromeHandle` an `isDropped(): boolean`, true once either the lock session's or the forward session's `exited` promise has resolved before `close()` was called. tools/qa/remote.ts (T-0367) copies it and reruns the suites on the laptop only when it is true.

## Acceptance
- [ ] Tests (fail first) with fake sessions:
  - the forward session is opened with probePort;
  - isDropped is false while both sessions are alive;
  - it becomes true when either exits early;
  - it stays false after a normal close().
- [ ] `node tools/ci/pc-secrets.ts` is clean, and `corepack pnpm gate` passes.
