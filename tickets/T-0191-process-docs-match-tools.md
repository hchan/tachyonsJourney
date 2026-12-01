---
id: T-0191
title: Bring process docs in line with the tools
kind: process
status: ready
chapter: none
parent: none
size: M
model: haiku
depends: [T-0190]
files: [CLAUDE.md, docs/BRANCHING.md, docs/OPTIMISTIC-CI.md, tickets/README.md, .claude/hooks/guard-git.mjs]
---
## Goal
Fix the stale guard-git bullet (hook is now a no-op; owner to say whether to delete it), BRANCHING '(planned)' scripts that exist, 'reset' vs revert, real branch names (t-0141, not t-NNNN-slug), when ids are assigned. Never touch .claude/settings.json.

## Acceptance
- [ ] No tool that exists is marked planned; docs-reviewer clean.

## Audit note (2026-12-01)
The "commit the pending edits" item was already fixed; dropped from the goal. All depends are done.
