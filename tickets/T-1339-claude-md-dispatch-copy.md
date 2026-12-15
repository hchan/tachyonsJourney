---
id: T-1339
title: CLAUDE.md says ci:dispatch makes a node_modules copy
kind: docs
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [CLAUDE.md]
---
## Goal
CLAUDE.md line ~22 says ci:dispatch sets up a worktree with a node_modules link; since T-1321/T-1325 it makes a copy-on-write clone. Change only that phrase to node_modules copy (clone). CLAUDE.md is a single-writer shared file: no other agent edits it while this runs. One-line diff, nothing else.
