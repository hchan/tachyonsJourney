---
id: T-0392
title: Review fixes for T-0390 and T-0226 (dispatch refusals, CI chrome check)
kind: ci
status: ready
chapter: none
size: S
model: sonnet
depends: []
files:
  - tools/ci/dispatch.ts
  - tools/ci/dispatch.test.ts
  - .github/workflows/ci.yml
  - tools/ci/ci-workflow.test.ts
---

## Goal

Code-reviewer findings of 2026-12-01:
- `dispatch.ts`: a ticket already committed skips the "id already used" check, so a reverted ticket's id dispatches again and is only caught by `merge.ts` (exit 6). For committed tickets, still refuse when `git log --all` has a `Merge ... (T-NNNN)` or a revert of that id.
- `dispatch.ts`: only `status: done` is refused. Require `status: ready` and name the refused status in the error.
- `dispatch.test.ts`: "refuses a tracked ticket whose branch exists" depends on the previous test's branch. Make it set up its own.
- `ci.yml`: if `google-chrome` is missing, `--chrome "$(command -v google-chrome)"` passes an empty string. Add a step that fails clearly when `command -v google-chrome` finds nothing, or drop `--chrome` and let the runner resolve Chrome.
- `ci-workflow.test.ts`: the job slice runs to the end of the file. Cut it at the next top-level job (`^  \w+:`).

Tests use temporary git repos under `~/.scratch`, never `/tmp`, and never touch the real repo. Do NOT run Prettier on files outside this list.

## Acceptance

- New tests fail before the change: a reverted id refused, a `blocked` ticket refused.
- `corepack pnpm gate` exits 0.
