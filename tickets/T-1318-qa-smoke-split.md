---
id: T-1318
title: Smoke suite in its own file with a tested classifier
kind: code
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: [T-1316]
files: [tools/qa/run.ts, tools/qa/suites/smoke.ts, tools/qa/suites/smoke.test.ts]
---
## Goal
smoke is private to run.ts and untested. Move it to suites/smoke.ts with a pure classifier for off-origin requests, HTTP 400+ and console errors. The privacy.html fetch under --base is unguarded: a network error aborts the whole run with exit 2; turn it into a smoke problem string. Tests: data:, blob: and about:blank allowed; off-origin and 404 flagged; a throwing fetch becomes a problem string. Run code-reviewer.
