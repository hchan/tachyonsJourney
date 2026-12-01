---
id: T-0273
title: No network or tracker scan
kind: ci
status: ready
chapter: none
size: S
model: sonnet
depends: []
files: [tools/ci/no-network.ts, tools/ci/no-network.test.ts]
---

## Goal
Scan src/**, index.html and dist/ (if present) for fetch, XMLHttpRequest, WebSocket, EventSource, sendBeacon and external URLs. SVG namespace allowed. Print file:line rule only. Strip-only TS for node --test.

## Acceptance
- [ ] Fixtures built at runtime fail; the real repo exits 0.
- [ ] Gate green.
