---
id: T-1483
title: size-check.ts: test the exceeded-budget count on stderr
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [tools/ci/size-check.test.ts]
---
## Goal
Cover tools/ci/size-check.ts:129-130. Build a fake dist with a JS chunk over its entry budget and a non-JS file over NON_JS_BUDGET; expect exit 1 and stderr matching /2 budget\(s\) exceeded/. Also one case with only the non-JS file over: /1 budget\(s\) exceeded/. The existing after() hook cleans ~/.scratch; keep payloads small if the budgets allow.
Test-only: do not edit the tool itself. Use temp dirs under ~/.scratch (the existing fixtures do) and clean up. Show each new test fails when the behaviour is broken (mutate, run, restore). Run `node --test` on the file, then the gate.
