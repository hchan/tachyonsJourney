---
id: T-1326
title: smoke suite origin check and fetch timeout
kind: code
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: [T-1318]
files: [tools/qa/suites/smoke.ts, tools/qa/suites/smoke.test.ts]
---
## Goal
Review of T-1318: the same-origin check uses url.startsWith(origin), so port 41730 matches 4173. Compare new URL(url).origin === origin in a try, with a test for the port-prefix case. Give the default fetchFn AbortSignal.timeout(5000) so a hung server fails the run. Add a responseProblem(...,400) boundary test. Do not edit docs/PLAYTEST.md.
