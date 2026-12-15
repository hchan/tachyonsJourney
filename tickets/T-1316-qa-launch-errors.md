---
id: T-1316
title: QA Chrome launcher handles a failed start and a crash
kind: code
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [tools/qa/chrome.ts, tools/qa/chrome.test.ts, tools/qa/run.ts]
---
## Goal
Nothing listens for the child process error event in launchChrome or on the vite preview spawn in run.ts, so a bad --chrome path or missing corepack crashes uncaught with exit 1 and no report.json. A Chrome killed by a signal has exitCode null so the startup loop waits the full 30 s. Failing tests first: a fake child emitting error (ENOENT) makes launchChrome reject with a clear message; a fake exiting with signalCode SIGSEGV and exitCode null rejects well before timeoutMs. Handle the error event on the vite spawn too. Kill only our own PIDs. Run code-reviewer.
