---
id: T-0339
title: Re-land the `qa play` suite (T-0329) after its false revert
kind: ci
status: done
chapter: none
parent: T-0329
size: S
model: sonnet
depends: [T-0338]
files: [tools/qa/run.ts, tickets/done/T-0339-reland-qa-play.md]
---
## Goal
T-0329 (merge 05d1fc6) was reverted in 6069427 by a false bisect: the flaky `land.test.ts` checkout error that T-0338 fixed. T-0329 itself changed only `tools/qa/run.ts`. This ticket brings that file back unchanged from f433426 on a fresh branch from master, as the CLAUDE.md re-land lesson says.

## Acceptance
- [ ] `tools/qa/run.ts` matches f433426.
- [ ] `corepack pnpm gate` passes (checked by the landing).
