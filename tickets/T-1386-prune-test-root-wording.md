---
id: T-1386
title: prune tests: skip as root, fix error wording
kind: code
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: [T-1384]
files: [tools/ci/prune.ts, tools/ci/prune.test.ts]
---
## Goal
Review of T-1384: the read-only-directory exit-1 test fails when run as root; skip it with a reason when process.getuid() is 0, or make the removal fail without mode bits. The bad --main message says rev-list failed but the command is rev-parse --verify; reword it to name the unknown ref (keep tests matching nope and unknown revision).
