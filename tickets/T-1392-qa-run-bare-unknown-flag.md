---
id: T-1392
title: qa run: reject a bare unknown flag
kind: code
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: [T-1391]
files: [tools/qa/run.ts, tools/qa/run.test.ts]
---
## Goal
Review of T-1385 to T-1389: --x=y now says 'unknown flag', but a bare --bogus is silently ignored. Reject any -- argument in neither valueFlags nor the on-off set (exit 2, 'unknown flag --bogus'). Keep the on-off list in one place. Add tests that fail first; no build or Chrome in tests.
