---
id: T-0190
title: Make ci:merge the only landing path
kind: ci
status: draft
chapter: none
parent: none
size: M
model: sonnet
depends: []
files: [tools/ci/merge.ts, tools/ci/ci.test.ts, .gitattributes, docs/OPTIMISTIC-CI.md]
---
## Goal
Process review 2026-11-30: ~/.scratch/land.sh bypasses tools/ci/merge.ts (no lock, no automatic revert of a new red, blind CHANGELOG conflict stripping, id doubled in merge subjects, many 'Sync master' commits). Add --ticket and --changelog to merge.ts (sets the ticket done, adds the changelog line, subject 'Merge <what> (T-NNNN)' once), CHANGELOG.md merge=union, keep lock, revert and full gate. Retire land.sh.

## Acceptance
- [ ] ci.test.ts: failing gate reverts; subject holds the id once; CHANGELOG conflict does not stop the merge.
