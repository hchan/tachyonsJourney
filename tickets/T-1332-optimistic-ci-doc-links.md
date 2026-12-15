---
id: T-1332
title: OPTIMISTIC-CI doc: ci:land node_modules link check
kind: docs
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [docs/OPTIMISTIC-CI.md, tools/ci/process-docs.test.ts]
---
## Goal
T-1331 made land.ts scan main node_modules before any merge: a link into .claude/worktrees or a scan error exits 1 with nothing merged, no check run, last-green untouched, and prints the repair hint (corepack pnpm install --frozen-lockfile in main). Add a flow step before step 2, update the exit-code line and the land.ts row, and the dispatch.ts row (each worktree gets its own node_modules copy). Add a guard test asserting the doc says this. If exit-codes-doc.test.ts also parses this doc, add it to files and keep it green. Describe only what exists; run docs-reviewer.
