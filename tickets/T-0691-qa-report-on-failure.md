---
id: T-0691
title: QA runner - write report.json when a run fails
kind: feature
status: ready
chapter: none
size: M
model: sonnet
priority: high
depends: [T-0652]
files: [tools/qa/run.ts, tools/qa/run.test.ts, tools/qa/remote.ts, tools/qa/remote.test.ts, tools/qa/cdp.ts, tools/qa/cdp.test.ts, docs/TESTING.md, docs/PLAYTEST.md]
---

## Goal

T-0610's failed run wrote no report (`tools/qa/run.ts` catch near line 284 prints one line and returns 2). First read T-0652's diff (`git log -p master -- tools/qa`) and skip anything it already did.

1. On exit 2, still write `<out>/report.json` with `ok: false`, `stage` (`build`, `acquire`, `renderer` or `suite:<name>`), `errorCode`, the requested mode and any suite results so far. Never a host, IP, user or alias.
2. `PageUnresponsiveError` keeps the last probe try's error kind (refused, wrong target, timeout), redacted.
3. A socket that connects after the probe deadline is closed (`cdp.ts` `probeUntil`/`open`).
4. Document the failure report in `docs/TESTING.md` and `docs/PLAYTEST.md`.

Tests use fakes only; nothing runs on the GPU PC. Do NOT run Prettier outside these files.

## Acceptance

- [ ] Tests (fail first): a fake remote whose probe times out leaves a report with `ok: false`, `stage: renderer` and an error code; a late socket is closed.
- [ ] `corepack pnpm gate` exits 0.
