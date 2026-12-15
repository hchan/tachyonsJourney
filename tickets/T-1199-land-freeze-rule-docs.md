---
id: T-1199
title: land.ts: header and freeze rule match what the code does
kind: fix
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [tools/ci/land.ts, docs/OPTIMISTIC-CI.md]
---
## Goal
From the re-review. land.ts line 12 says frozen is written only when the base was already red, but T-1196 writes it after any red, including a flaky red and a signal-killed check. Fix the header comment and state the rule in OPTIMISTIC-CI.md (how to clear it: the existing --fix-red path). Do not change behaviour. If you think a killed check should not freeze, say so in followups instead.
