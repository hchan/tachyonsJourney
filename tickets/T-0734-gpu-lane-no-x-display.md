---
id: T-0734
title: GPU lane - Chrome GPU process dies with no X display, so the page never answers
kind: fix
status: draft
chapter: none
size: S
model: sonnet
priority: high
depends: [T-0652]
files:
  [
    tools/qa/chrome-flags.ts,
    tools/qa/chrome-flags.test.ts,
    tools/qa/remote-chrome.ts,
    tools/qa/remote-chrome.test.ts,
    docs/qa/REMOTE-PROBE.md,
  ]
---

## Goal

T-0652 found (docs/qa/REMOTE-PROBE.md) that the PC Chrome's GPU process exits at start with
`ANGLE Display::initialize error 12289: Could not open the default X display`, and the page's renderer then
never answers `Runtime.evaluate`. Try, one at a time, with `qa smoke --remote --debug` (at most 3 remote
runs, 07:00-22:30, tool's lock and guards): `--use-angle=gl-egl` (maybe with `--ozone-platform=headless`),
then setting `DISPLAY` in the inner script. Keep the fix that gives `browserHost: pc`. Add a test with fakes
that fails first, and optionally an early `GPU process failed` reason read from the Chrome log.

## Acceptance

- [ ] One remote smoke after the fix gives `browserHost: pc` and a report.
- [ ] Test fails first; `corepack pnpm gate` exits 0.
