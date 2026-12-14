---
id: T-0320
title: Re-land the T-0039 docs honesty test on current master
kind: docs
status: done
chapter: none
parent: T-0039
size: S
model: opus
depends: [T-0225]
files: [tools/ci/docs-links.test.ts, docs/TESTING.md, docs/REPO-MAP.md, docs/README.md, tickets/done/T-0039-docs-repo-test.md, tickets/done/T-0320-reland-docs-honesty-test.md]
---

## Goal

T-0039 landed as f119489 and was reverted in 9e64d56: its new docs test failed once T-0225 added the top-level `tests/` directory. Re-applying the old merge would also bring back a follow-up ticket numbered T-0317, which clashes with the T-0317 that is now on master. So the fixed T-0039 files (from 15a3d14) land here as one clean commit on master, under this id. T-0039 is marked done with a pointer to this ticket.

## Acceptance

- `node --test tools/ci/docs-links.test.ts` passes on master, including the `tests/` row in REPO-MAP and the RELEASE-CHECKLIST path in `knownBroken`.
- The broken-paths follow-up is renumbered by landing (no clash with T-0317).
- `corepack pnpm gate` passes.
