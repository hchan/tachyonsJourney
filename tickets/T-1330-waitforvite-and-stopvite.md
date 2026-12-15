---
id: T-1330
title: waitForVite helper and stopVite group kill after wrapper exit
kind: code
chapter: none
status: ready
priority: normal
size: M
model: sonnet
depends: [T-1323]
files: [tools/qa/run.ts, tools/qa/helpers.ts, tools/qa/helpers.test.ts]
---
## Goal
Review of T-1323: (1) stopVite skips the process-group kill when vite.signalCode is set, but vite is the detached corepack wrapper, so a vite process in the group can survive. Keep the stopped latch, gate only on vite?.pid, treat ESRCH from process.kill(-pid) as already gone. Kill only our own group. (2) Move the readiness and early-exit logic out of main() into waitForVite(child, url, deps) in helpers.ts; tests: child exits early (rejects quickly), spawn error gives the could-not-start message, stop called twice is safe. (3) chrome.test.ts is out of scope.
