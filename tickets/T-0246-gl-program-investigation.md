---
id: T-0246
title: Investigate the +1 GL program after title -> story -> title
kind: investigation
status: ready
chapter: none
size: S
model: sonnet
depends: [T-0222]
files: [tools/qa/probes/glCount.ts, docs/qa/gl-programs.md]
---

## Goal
QA saw 3 GL programs instead of 2 after one story round trip. Using the VITE_E2E probe (__tjProbe.memory, contexts), count GL objects per context over three title->story->title cycles. Flat after the first cycle = shader compiled on first use (record it). Growing each cycle = leak: file a fix ticket (tickets/T-new-*.md). Own headless Chrome only (tools/qa runner), never the owner's browser.

## Acceptance
- [ ] docs/qa/gl-programs.md has a per-context table per cycle and a verdict.
- [ ] Gate green.
