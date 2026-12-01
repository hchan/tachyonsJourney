---
id: T-0190
title: Make ci:merge the only landing path
kind: ci
status: ready
chapter: none
parent: none
size: M
model: sonnet
depends: [T-0278]
files: [tools/ci/merge.ts, tools/ci/merge-ticket.test.ts, .gitattributes]
---
## Goal
Process review 2026-11-30: ~/.scratch/land.sh bypasses tools/ci/merge.ts (no lock, no automatic revert of a new red, blind CHANGELOG conflict stripping, id doubled in merge subjects, many 'Sync master' commits). Add `--ticket T-NNNN` to merge.ts: `git merge --no-ff --no-commit`, then set the ticket `done`, append the CHANGELOG line from the branch's `Changelog:` commit-body line (fall back to the ticket title), renumber any `tickets/T-new-*.md` (via T-0278), and make one commit `Merge <what> (T-NNNN)`. Add `--no-check` for batches. `CHANGELOG.md merge=union` in .gitattributes. Keep the lock, the test-deletion refusal, risk-based check vs gate and automatic revert. Refuse to re-merge a reverted ticket and print the `git revert <revert-sha>` to run. Check logs go to ~/.scratch/ci/. Do not edit docs/OPTIMISTIC-CI.md (owner has uncommitted edits).

## Acceptance
- [ ] Temp-repo tests: one commit per ticket on master; subject holds the id once; ticket is done; CHANGELOG line added; a T-new file is renumbered; a CHANGELOG conflict does not stop the merge; a red check is reverted.
- [ ] `corepack pnpm gate` exits 0.
