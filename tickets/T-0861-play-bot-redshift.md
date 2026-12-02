---
id: T-0861
title: Play bot plays mg-redshift so the run reaches the ending
kind: bug
status: ready
chapter: ch10-the-runaway-galaxies
parent: none
priority: high
size: S
model: sonnet
depends: [T-0826]
files: [tools/qa/suites/playthrough.ts, tools/qa/helpers.ts, tools/qa/helpers.test.ts]
---
## Goal
`qa play --local` (run ~/.scratch/qa-runs/t0826-1) gets stuck for 120s on mg-redshift in ch10 because the bot has no case for it (it only takes the fallback click), so the run never reaches the ending and T-0826's Title-return memory check is never exercised on a live run. Teach the bot to complete or skip mg-redshift (nobody loses for good: use Skip for now after a retry), then run `qa play --local` and confirm the Title-return check reports.
## Acceptance
- [ ] A live `qa play --local` reaches the ending and logs `Title after the ending: ...`.
- [ ] `corepack pnpm gate` exits 0.
## Notes / DO NOT
No src/ edits. If the Title check reports a real leak, file a separate ticket with the evidence.
