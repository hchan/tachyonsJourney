---
id: T-0570
title: QA runner - PageUnresponsiveError on the GPU lane must fall back to the laptop
kind: fix
status: ready
chapter: none
size: S
model: sonnet
priority: high
depends: []
files: [tools/qa/run.ts, tools/qa/run.test.ts, tools/qa/cdp.ts, tools/qa/cdp.test.ts, tools/qa/remote.ts, tools/qa/remote.test.ts, tools/qa/remote-chrome.ts, tools/qa/remote-chrome.test.ts]
---

## Goal

`corepack pnpm qa smoke --remote` (2026-12-01, twice) failed with "The browser page did not answer a probe." (`PageUnresponsiveError`, `tools/qa/cdp.ts`) and exit 2. The class JSDoc says "the runner falls back to the laptop", but it did not. The same suite passes with `--local`.

1. Find where `PageUnresponsiveError` (code `CHROME_FAILED`) is caught or not caught on the remote path; adjust the file list in your report if the real runner file differs. Make the default (no flag) and `--remote` modes fall back to local Chrome on this error, logging one line `remote browser unresponsive; falling back to local`, and record `browser: local (fallback)` in report.json. With `--remote` given explicitly, still fall back but exit non-zero only if the local run also fails.
2. Release the GPU-lane lock and close the remote tunnel/browser before falling back.
3. Do not run anything on the GPU PC; tests use fakes only. Never write host, IP, user or key details anywhere.

Do NOT run Prettier outside these files.

## Acceptance

- [ ] Test (fails first): a fake remote whose probe times out leads to a local run, a released lock and `browser: local (fallback)`.
- [ ] `corepack pnpm gate` exits 0.
