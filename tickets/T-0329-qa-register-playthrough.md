---
id: T-0329
title: Register the playthrough suite in the QA runner
kind: ci
status: dropped
chapter: none
parent: T-0223
size: S
model: sonnet
depends: [T-0223]
files: [tools/qa/run.ts, package.json]
---
## Goal
`tools/qa/suites/playthrough.ts` exports a runner-shaped `playthrough(cdp, url, out)` but T-0223 could not touch `run.ts`, so `qa play --reduced` does not exist yet. Add `play` to SUITES in run.ts (the runner must build with `VITE_E2E=1`: the playthrough needs `window.__tjProbe`, and the current runner builds without it), and forward `--reduced`, `--seed-save`, `--cycles`. Until then run `node tools/qa/suites/playthrough.ts --reduced`.

## Acceptance
- [ ] `corepack pnpm qa play --reduced` reaches the ending.
- [ ] `corepack pnpm gate` green.

## Audit note (2026-12-01)
Reverted (6069427), superseded by T-0339: `tools/qa/run.ts` has `play` in SUITES.
