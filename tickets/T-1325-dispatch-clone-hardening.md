---
id: T-1325
title: dispatch clone cleanup, fallback warning, wider worktreeLinks
kind: code
chapter: none
status: ready
priority: normal
size: M
model: sonnet
depends: [T-1321]
files: [tools/ci/dispatch.ts, tools/ci/dispatch.test.ts]
---
## Goal
Review of T-1321 found: (1) if cp -cR fails partway, remove the partial <wt>/node_modules before the plain cp -R retry (else it nests node_modules/node_modules), and put the first stderr in any final error; (2) print a warning when the slow full-copy fallback is used, use cp -R --reflink=auto on Linux; (3) worktreeLinks must also scan .pnpm/node_modules and its @scope folders, and compare resolved real paths under <main>/.claude/worktrees instead of a substring; (4) report failed cleanup in the catch block. Put cp behind an injectable function so tests cover fail-then-fallback and clone failure removing worktree and branch. Do not edit land.ts (T-1324 owns it).
