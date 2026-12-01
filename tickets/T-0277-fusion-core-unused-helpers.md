---
id: T-0277
title: Remove or reuse unused canSkip, hintFor and resultFor in src/core/fusion.ts
kind: task
status: draft
chapter: ch02
parent: T-0082
size: S
model: sonnet
files: [src/core/fusion.ts, src/core/fusion.test.ts]
---
## Goal
After T-0082, FusionGame no longer calls `canSkip`, `hintFor` or `resultFor` (the base class owns skip rules and results; the shared panel shows `spec.hint`). Either delete them with their tests, or have the panel hint use the specific "Harry got there last" text via a spec/panel hook. Decide, then do it.
