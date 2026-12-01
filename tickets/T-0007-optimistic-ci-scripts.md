---
id: T-0007
title: Optimistic-CI scripts: check, merge, push-gate, pre-push hook
kind: process
status: ready
chapter: none
parent: none
size: M
model: sonnet
depends: [T-0005]
files: [tools/ci/check.ts, tools/ci/merge.ts, tools/ci/push-gate.ts, tools/ci/risk.ts, .githooks/pre-push, package.json]
---
## Goal
Cheap check vs full gate; merge script (lock, --no-ff, conflict-marker scan, deleted-tests refusal, post-merge check, auto-revert of a NEW red, freeze on an already-red master); push-gate (full gate on a clean copy, refuses red, never pushes by itself); pre-push hook refuses a push without a green record. Use pnpm, not npm. Risky paths get the full gate before merge. Owner prefers optimistic CI: merge first, gate later.

## Acceptance
- [ ] Scripts exit with documented codes; a deliberate type error is auto-reverted in a throwaway test repo.
