---
id: T-0531
title: Re-baseline the provisional entry chunk budget
kind: ci
status: ready
chapter: none
size: S
model: sonnet
priority: high
depends: []
files: [tools/ci/size-check.ts, tools/ci/size-check.test.ts]
---

## Goal

`corepack pnpm gate` is red on master at the `size` step only: the entry chunk is about 42.6 kB gzip against the PROVISIONAL 42.12 kB budget (owner decision D9 still open). Each ticket passed alone; together, landed story data and teaching panels (T-0510 to T-0515, T-0446, T-0455) went over. Following the T-0440 precedent, set the entry budget to a fresh `size-check` measurement on a fresh build of this branch + 5%, and add a comment line with the date, the measurement and this ticket id. Do not change the other budgets. First, report in your final message the 5 biggest modules in the entry chunk (e.g. from `vite build` output or a rollup visualiser run in ~/.scratch, no new dependencies), so a follow-up can move them to lazy chunks.

Do NOT run Prettier outside these files.

## Acceptance

- [ ] `corepack pnpm gate` exits 0 (including `size`).
- [ ] If `size-check.test.ts` pins the entry budget, it is updated.
