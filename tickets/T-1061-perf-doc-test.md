---
id: T-1061
title: Guard PERFORMANCE.md sample window and places
kind: test
chapter: none
parent: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [tools/qa/perf-doc.test.ts, tools/qa/suites/perf.ts]
---
## Goal
Add a node:test doc guard (style of tools/qa/resolutions-doc.test.ts). '3 seconds' equals SAMPLE_MS/1000; backticked set-piece names equal the non-title places in perf.ts (export the list only if needed); doc names perf.json, report.json and VITE_E2E=1. Prove it fails first by changing SAMPLE_MS locally.
