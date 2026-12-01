---
id: T-0002
title: Replace the legacy CLAUDE.md; keep legacy notes in legacy/BUILDING.md
kind: docs
status: done
chapter: none
parent: none
size: S
model: sonnet
depends: [T-0001]
files: [CLAUDE.md, legacy/BUILDING.md]
---
## Goal
New CLAUDE.md for the rewrite; old build notes preserved under legacy/.

## Acceptance
- [ ] `grep -ci gradle CLAUDE.md` is 0 outside the legacy note.
