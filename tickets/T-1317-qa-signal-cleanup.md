---
id: T-1317
title: Ctrl-C on the standalone play runner cleans up vite and Chrome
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
main() in playthrough.ts sets no SIGINT or SIGTERM handler, so Ctrl-C leaves our vite preview process group and Chrome running. Add installSignalCleanup(closers) to helpers.ts and use it in main(). Also make the readiness loop in buildAndServeE2E sleep after a non-ok response instead of spinning. Failing tests first: with a fake process emitter, SIGINT runs every closer once and exits 130; a fake fetch returning 404 waits between tries. Kill only our own PIDs. Run code-reviewer.
