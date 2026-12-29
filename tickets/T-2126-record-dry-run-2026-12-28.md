---
id: T-2126
title: Record the 2026-12-28 release dry run
kind: docs
status: ready
chapter: none
parent: T-0090
priority: normal
size: S
model: opus
depends: []
files: [docs/RELEASE-CHECKLIST.md]
---

## Goal

The release dry run was repeated on 2026-12-28 at a231b2bd, after the graphics work, and every step exited 0. Record it
in `docs/RELEASE-CHECKLIST.md` and point the open release row at it.

## Acceptance

- [ ] A "Dry run 2026-12-28 (a231b2bd)" section lists each step, command, exit code and time.
- [ ] It says plainly that the picture comparison was skipped, what was not run, and what landed after the run.
- [ ] `node --test tools/ci/release-checklist-doc.test.ts` passes.

## Notes / DO NOT

- T-0099 stays blocked on the owner's go.
