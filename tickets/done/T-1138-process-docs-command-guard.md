---
id: T-1138
title: Command and path guard for DISPATCH.md and DEFINITION-OF-DONE.md
kind: task
chapter: none
status: dropped
priority: normal
size: S
model: sonnet
depends: []
files: [tools/ci/process-commands-docs.test.ts]
---
## Goal
Test-only. Every 'pnpm <script>' and tools/ci/*.ts path named in docs/DISPATCH.md and docs/DEFINITION-OF-DONE.md exists in package.json scripts or on disk. Runs under node --test. First check existing tools/ci/*docs*.test.ts; if one already covers this, extend nothing and report instead (then edit only that file and list it). Acceptance: a renamed script turns it red.

Dropped: tools/ci/docs-links.test.ts already checks pnpm scripts and backticked paths in every docs/*.md, including these two (builder report, 2026-12-15).
