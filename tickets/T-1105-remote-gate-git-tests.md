---
id: T-1105
title: Plan: tests that need git on the GPU PC remote gate
kind: docs
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [tickets/T-1105-remote-gate-git-tests.md]
---
## Goal
Give 'Tests that need git (planned)' in docs/ci/REMOTE-GATE.md (lines 84-101) a real id. Draft only: options and the recommended choice, no code, no host details.

## Options
The tar carries files, not history, and leaves out `.git`. These tests call git: `ci.test.ts`, `land.test.ts`, `merge-ticket.test.ts`, `pc-secrets.test.ts`, `gpu-config.test.ts` (all under `tools/ci/`).

| Option         | How                                                                                       | Cost                                                |
| -------------- | ----------------------------------------------------------------------------------------- | --------------------------------------------------- |
| Shallow `.git` | Add a shallow `.git` to the tar (`git clone --depth 1` shape) so these tests find a repo. | Tests that need history or other branches can fail. |
| Git on the PC  | Run `git init` and one commit of the extracted tree in the run directory.                 | Needs git on the PC; about one extra second per run. |

## Recommendation
Git on the PC: a fresh `git init` and a single commit, since git is already a requirement. Tests that need real history stay laptop-only and are skipped on the PC with a named reason. Build as a follow-up code ticket once the owner agrees.
