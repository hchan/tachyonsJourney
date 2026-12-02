---
id: T-0731
title: Docs index row for docs/qa/REMOTE-PROBE.md
kind: docs
status: ready
chapter: none
size: S
model: sonnet
priority: high
depends: []
files: [docs/README.md, docs/qa/REMOTE-PROBE.md]
---

## Goal

T-0652 writes `docs/qa/REMOTE-PROBE.md` (remote QA probe failure: symptom, evidence, cause, using `--debug`) but may not edit the shared `docs/README.md` index, so its gate is red on "every doc under docs/ is linked from the index". This ticket lands in the same batch as T-0652.

1. Copy T-0652's doc so this branch's gate can check the link: `git checkout t-0652 -- docs/qa/REMOTE-PROBE.md` (identical content; the merge then has no conflict).
2. Add one row in the QA section of `docs/README.md`, matching the existing style: `docs/qa/REMOTE-PROBE.md` | Remote QA probe failure: symptom, evidence, cause, using --debug.

Do NOT run Prettier outside `docs/README.md`; do not edit REMOTE-PROBE.md's text.

## Acceptance

- [ ] `corepack pnpm gate` exits 0; `node tools/ci/pc-secrets.ts` clean.
