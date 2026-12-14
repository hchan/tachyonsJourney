---
id: T-0380
title: "qa says which PC guard stopped a remote run"
kind: code
status: done
chapter: none
size: M
model: sonnet
depends: [T-0378]
files: [tools/qa/remote-chrome.ts, tools/qa/remote-chrome.test.ts, tools/qa/remote.ts, tools/qa/remote.test.ts, tickets/done/T-0380-qa-busy-detail.md]
---
## Goal
Use T-0378's `classifyLockExit(code, lines)` detail in QA.
- `RemoteChromeError` gets optional `detail`. `defaultTimeoutMs` counts 2 lock waits (guard + lane), not 3. Only fd 9 is held now: `8>&- 9>&-` becomes `9>&-`; update comments.
- `Browser` gets `fallbackDetail`; `browserLine` prints e.g. `browser: local (fallback: PC_BUSY, PC busy: load 28 > 20)`; report.json gets `fallbackDetail`. `fallbackReason` codes stay unchanged.
- `--remote` throws e.g. `PC busy: GPU lane held by another job`.

## Acceptance
- [ ] Tests (fail first): `TJ_EXIT 77` gives the lane detail; `TJ_BUSY 28.0 9000000` + `TJ_EXIT 75` gives `load 28 > 20`; QUIET_HOURS message unchanged.
- [ ] `corepack pnpm gate` passes.
