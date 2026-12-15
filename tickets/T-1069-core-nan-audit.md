---
id: T-1069
title: Audit src/core pure functions for NaN and Infinity holes
kind: task
chapter: none
parent: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/core/nanAudit.test.ts]
---
## Goal
T-1052, T-1057, T-1062 and T-1063 were all NaN or Infinity bugs. Write one test file that feeds NaN, Infinity and -Infinity to the exported pure number functions in src/core (skip ones already covered) and asserts finite, in-range results or a documented clamp. Report any function that fails as a follow-up bug ticket (T-new-*) in the report; do not fix them here.
