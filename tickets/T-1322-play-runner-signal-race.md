---
id: T-1322
title: Play runner Ctrl-C gives exit 130/143 and never leaks vite
kind: code
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [tools/qa/helpers.ts, tools/qa/helpers.test.ts, tools/qa/suites/playthrough.ts]
---
## Goal
Code-reviewer on T-1317. (1) playthrough.ts ~535: the signal handler does not stop main(), so main() writes a fatal report.json and process.exit(1) races the 130/143 exit. Make installSignalCleanup record the interrupt code and have main() check it before writing the report, or exit from the handler after the closers finish. (2) playthrough.ts ~529: the handler is installed only after buildAndServeE2E returns, so Ctrl-C during waitUntilReady leaves the detached vite group running; install the handlers first and register vite stop as soon as it is spawned (as run.ts does). (3) helpers.ts ~111: stop() runs up to three times; add a stopped flag and check vite.signalCode === null so we never signal a group twice. (4) waitUntilReady: no sleep after the last try; move the buildAndServeE2E doc comment back above it. Tests: SIGTERM gives 143; exit waits for an async closer; waitUntilReady with a throwing fetch and the give-up false return; stop is idempotent. Kill only our own PIDs. Run code-reviewer.
