---
id: T-0651
title: Remove committed __pycache__ files and ignore them
kind: fix
status: ready
chapter: none
size: S
model: sonnet
priority: high
depends: []
files: [.gitignore, tools/gpu/stages/__pycache__/]
---

## Goal

T-0625 committed `tools/gpu/stages/__pycache__/*.pyc` (Python bytecode from running the stage unittests). Remove them from git with `git rm -r --cached tools/gpu/stages/__pycache__` and delete the folder, and add `__pycache__/` and `*.pyc` to `.gitignore`. No other changes.

## Acceptance

- [ ] `git ls-files | grep -c __pycache__` prints 0; running `python3 -I -m unittest discover -s tools/gpu/stages` leaves `git status` clean.
- [ ] `corepack pnpm gate` exits 0.
