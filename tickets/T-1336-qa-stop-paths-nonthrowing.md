---
id: T-1336
title: QA stop paths must not throw over the real result
kind: code
chapter: none
status: ready
priority: normal
size: M
model: sonnet
depends: [T-1330]
files: [tools/qa/run.ts, tools/qa/helpers.ts, tools/qa/helpers.test.ts]
---
## Goal
Review of T-1330: (1) run.ts main() finally calls stopVite(), which rethrows non-ESRCH kill errors and so replaces main()s exit code or original error; catch and log it there. (2) In the run.ts exit handler stopVite() runs before the Chrome handle cleanups and in helpers.ts process.once(exit, stop): a throw skips the rest; make stoppers in exit handlers non-throwing or clean Chrome first. (3) buildAndServeE2E failure path calls stop() directly and callers expect null; catch around it. (4) helpers.ts:141 child.once(error) should be on() so a second error event cannot crash. Tests first for each.
