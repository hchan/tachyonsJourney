---
id: T-0039
title: Docs honesty test, TESTING and REPO-MAP
kind: docs
status: ready
chapter: none
parent: none
size: M
model: sonnet
depends: [T-0005, T-0030]
files: [tools/ci/docs-links.test.ts, docs/TESTING.md, docs/REPO-MAP.md, docs/README.md]
---
## Goal
One test: every doc linked from the index, relative links resolve, backticked paths and pnpm scripts exist unless marked (planned), no IPv4 or user@host strings, REPO-MAP covers every top-level directory.

## Acceptance
- [ ] `corepack pnpm test` passes.
