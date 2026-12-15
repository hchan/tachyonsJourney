---
id: T-1298
title: Add dist-refs.ts to the OPTIMISTIC-CI script table
kind: docs
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [docs/OPTIMISTIC-CI.md]
---
## Goal
Add a row for dist-refs.ts: usage node tools/ci/dist-refs.ts [distDir] [base]; exit codes 0 ok, 1 problems, 2 no dist or bad base; test dist-refs.test.ts. process-docs.test.ts and exit-codes-doc.test.ts stay green. Verify the usage and exit codes against the source first.
