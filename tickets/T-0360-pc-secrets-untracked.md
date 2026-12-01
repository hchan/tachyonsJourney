---
id: T-0360
title: "pc-secrets also scans new, untracked (not ignored) files"
kind: code
status: ready
chapter: none
parent: T-0359
size: XS
model: sonnet
depends: []
files: [tools/ci/pc-secrets.ts, tools/ci/pc-secrets.test.ts]
---
## Goal
pc-secrets scans only tracked files, so a builder's gate before `git add` passes, and the hit shows up only in the landing check (T-0352 and T-0358 were both reverted this way). Also scan `git ls-files --others --exclude-standard`.

## Acceptance
- [ ] A test with a hit in an untracked, non-ignored file fails the scan (fails before the change); ignored files are still skipped.
- [ ] `corepack pnpm gate` passes.
