---
id: T-0319
title: Register the visual QA suite in the runner
kind: test
status: done
chapter: none
parent: T-0225
size: S
model: sonnet
depends: [T-0225]
files: [tools/qa/run.ts, tools/qa/run.test.ts, tickets/done/T-0319-register-visual-suite.md]
---
## Goal
Register `visual` (from `tools/qa/suites/visual.ts`) in `SUITES` in `tools/qa/run.ts` and make `--update` reach it so baselines can be regenerated.
## Acceptance
- [ ] `tools/qa/run.test.ts`: usage for an unknown suite lists `visual` and `--update` (fails without the change).
- [ ] `corepack pnpm gate` passes.
## Notes / DO NOT
- `visual` reads `--update` from `process.argv` itself; the runner's suite parsing already skips `--` flags.
- Do not touch `tools/qa/helpers.ts` or `suites/playthrough.ts` (T-0223); expect a small conflict on the `SUITES` line.
- Do not create baseline PNGs.
