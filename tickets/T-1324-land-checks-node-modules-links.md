---
id: T-1324
title: ci:land fails when main node_modules links point into a worktree
kind: code
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: [T-1321]
files: [tools/ci/land.ts, tools/ci/land.test.ts]
---
## Goal
T-1321 added an exported worktreeLinks(nm) guard in tools/ci/dispatch.ts that nothing calls, and new worktrees now get a cloned node_modules. Worktrees dispatched before T-1321 still symlink to main and can rewrite its links. After the post-merge check, ci:land should call the guard on the main node_modules, and if any link points into .claude/worktrees print the count and the repair hint (see how worktreeLinks reports) and exit non-zero WITHOUT reverting any merge. Failing test first with a temp node_modules holding one such symlink. Do not edit package.json. Run code-reviewer.
