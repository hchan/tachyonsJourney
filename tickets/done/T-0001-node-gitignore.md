---
id: T-0001
title: Node-era .gitignore
kind: task
status: done
chapter: none
parent: none
size: S
model: haiku
depends: []
files: [.gitignore]
---
## Goal
Ignore node_modules, dist, .scratch, .claude/worktrees and local settings.

## Acceptance
- [ ] `git check-ignore node_modules .claude/worktrees` lists both.
