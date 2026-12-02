---
id: T-0609
title: Wait for the remote page by deadline; --remote never falls back
kind: fix
status: ready
chapter: none
size: M
model: sonnet
priority: high
depends: [T-0608]
files: [tools/qa/cdp.ts, tools/qa/cdp.test.ts, tools/qa/remote.ts, tools/qa/remote.test.ts, tools/qa/run.ts, tools/qa/run.test.ts, docs/TESTING.md, docs/art/GPU-TRANSPORT.md]
---

## Goal

`probePage` (`tools/qa/cdp.ts` ~55-78) gives the page only 2 x 5 s; before T-0420 the first command had 30 s, and the PC's cold d3d12 GPU process is slow to start.

1. Probe by deadline: remote 60 s, local 10 s, 5 s tries, reconnecting between tries. `report.json` records `pageReadyMs`.
2. Add a pure `pickPageTarget`: type `page`, never `devtools://` or `chrome-extension://`, preferring `about:blank` or the app's origin.
3. Owner decision (2026-12-01): `--remote` fails loudly and never falls back to the laptop (this reverses part of T-0570). Auto mode (no flag) keeps the fallback, including on PAGE_UNRESPONSIVE.
4. Fix the stale docs: `docs/TESTING.md` (the `--remote` fallback wording, PAGE_UNRESPONSIVE in the error table, the claim that no real PC run has happened) and the same claim in GPU-TRANSPORT.md §9 (remote smoke passed on the 4060 on 2026-12-01 at 13:01 and 13:20).

If T-0608's data shows a real GPU-process hang rather than a slow start, stop and report instead of guessing. Tests use fakes only. Never write host details. Do NOT run Prettier outside these files.

## Acceptance

- [ ] Tests: a page that answers at 20 s passes remotely; a page that never answers fails at the deadline; `--remote` exits non-zero rather than falling back; auto mode still falls back; `pickPageTarget` cases.
- [ ] `corepack pnpm gate` exits 0.
