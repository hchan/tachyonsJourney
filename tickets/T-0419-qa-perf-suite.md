---
id: T-0419
title: QA perf suite and docs/PERFORMANCE.md
kind: qa
status: ready
chapter: none
size: M
model: sonnet
depends: []
files: [tools/qa/suites/perf.ts, tools/qa/run.ts, tools/qa/perf.test.ts, docs/PERFORMANCE.md, docs/README.md]
---

## Goal

A `perf` suite for `node tools/qa/run.ts`: records frame time (p50, p95) and `renderer.info` (geometries, textures, calls) at Title and in each set piece, plus `webglRenderer` (the GPU name, never a host). Record only for now: it fails only if the page errors or a frame-time sample is missing; a budget is `(planned)`. Works in default mode (PC, else laptop). Add a fake-CDP unit test in `tools/qa/perf.test.ts`. Write `docs/PERFORMANCE.md` (what it measures, how to run, latest numbers left `(planned)`), link it from docs/README.md. Do not run the suite against the PC yourself. Do NOT run Prettier outside these files.

## Acceptance

- `corepack pnpm exec node --test tools/qa/perf.test.ts` passes; `corepack pnpm gate` exits 0.
- Report the command the main session should run.
