---
id: T-1388
title: remote-gate: parseNodeVersion edge cases, drop parseNodeMajor
kind: code
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: [T-1382]
files: [tools/gpu/remote-gate.ts, tools/ci/gpu-remote-gate.test.ts]
---
## Goal
Review of T-1382: add parseNodeVersion and nodeMeetsMin cases for garbage, TJ_NODE v24, v24.0.0-pre, v24.1.0 and v20.19.0. parseNodeMajor is now test-only: remove it and its test or rebuild it on parseNodeVersion. Note in the doc comment that pre-release output counts as too old. No host details.
