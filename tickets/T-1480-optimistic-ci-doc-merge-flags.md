---
id: T-1480
title: OPTIMISTIC-CI.md shows every merge.ts flag
kind: docs
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [docs/OPTIMISTIC-CI.md]
---
## Goal
docs/OPTIMISTIC-CI.md ~l.98 shows ci:merge usage as '<branch> [--ticket T-NNNN] [--no-check] [--fix-red]'; the header of tools/ci/merge.ts (l.2-3) also has [--subject "Merge x (T-NNNN)"] and [--allow-test-deletion]. Add both. ~l.13 says merge refuses a diff that deletes tests: add '(unless --allow-test-deletion)'. Doc tests to run: tools/ci/exit-codes-doc.test.ts and process-docs.test.ts.
Docs only: no code, test or ticket-status edits. Docs describe only what exists. No host, IP, alias or user details. Run the doc tests that read the file named below, plus `corepack pnpm docs:planned`, then the gate; run docs-reviewer-style checks on your own diff (links, paths, commands exist).
