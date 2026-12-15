---
id: T-1333
title: BRANCHING doc: dispatch clones node_modules
kind: docs
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [docs/BRANCHING.md]
---
## Goal
Line ~21 says ci:dispatch makes a node_modules link; since T-1321/T-1325 it makes a copy-on-write clone (cp -cR on macOS, cp -R --reflink=auto on Linux); a failed clone is deleted, a warning printed and a slow cp -R fallback used; if that fails the error includes the first stderr and the worktree and branch are removed. Match copyNodeModules in tools/ci/dispatch.ts. Note that worktrees dispatched before T-1321 may still symlink to main. Describe only what exists. Run docs-reviewer.
