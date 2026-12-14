---
id: T-1008
title: README: the chapter 9 ratio reads 2 : 5, not 5 : 14
kind: task
chapter: none
parent: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [README.md]
---
## Goal
README.md line 154 says "Create a 5 : 14 ratio of Mysterious Force of Gravity to Mysterious Force of Expansion". Change "5 : 14" to "2 : 5" (owner approved 2026-12-14). First grep the repo (src/story, docs, tests) for any other "5:14" or "5 : 14" and report them without editing; edit only README.md.
## Acceptance
- [ ] README line reads "2 : 5"; nothing else in the file changes.
- [ ] `corepack pnpm gate` exits 0.
