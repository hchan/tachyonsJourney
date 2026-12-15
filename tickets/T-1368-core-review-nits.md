---
id: T-1368
title: renderScale comments and Infinity test; share the step-index check in feedback
kind: code
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/core/renderScale.ts, src/core/renderScale.test.ts, src/core/feedback.ts]
---
## Goal
Review of T-1364/T-1366 found: (1) renderScale.ts cap and pixelBudget comments (lines ~15, 21-26) must say a non-finite value falls back to the default, so cap Infinity now means the default 3, not no cap. (2) Add a test case { cap: Infinity, pixelBudget: 1e12 } expecting 3 (cap undefined and Infinity cases passed on old code). (3) Optional: a finiteOr(v, d) helper in renderScale.ts. (4) Extract isStepIndex(v) in feedback.ts shared by recordConfusing and loadFeedback so the rules cannot drift. No behaviour change beyond the new test.
