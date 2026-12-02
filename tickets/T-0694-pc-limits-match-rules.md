---
id: T-0694
title: GPU PC guard - memory floor 4 GB and quiet hours from 22:30
kind: task
status: ready
chapter: none
size: S
model: sonnet
priority: normal
depends: [T-0652, T-0691]
files: [tools/gpu/pc-lock.ts, tools/ci/gpu-lock.test.ts, tools/qa/remote-chrome.test.ts, docs/art/GPU-TRANSPORT.md, docs/TESTING.md]
---

## Goal

The owner's PC rules (pause if MemAvailable < 4 GB; QA done by 22:30; no runs 23:00-07:00) are stricter than the tool: `tools/gpu/pc-lock.ts` uses a 3584 MiB memory floor and quiet hours from 23:00 (around lines 14 and 94).

1. Memory floor 4096 MiB for every lane.
2. Remote QA refuses to start from 22:30; art jobs keep 23:00. Quiet-hours checks need minutes, not just hours.
3. Update the quiet-hours message test in `tools/qa/remote-chrome.test.ts` if it pins the old time, and the two docs.

Tests use fakes and an injected clock; nothing runs on the PC. Never write host details. Do NOT run Prettier outside these files.

## Acceptance

- [ ] Tests (fail first): 22:29 allowed and 22:30 refused for QA; 4000 MiB free refused, 4096 MiB allowed.
- [ ] `corepack pnpm gate` exits 0.
