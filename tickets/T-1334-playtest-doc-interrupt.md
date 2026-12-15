---
id: T-1334
title: PLAYTEST doc: interrupting a run, helpers and smoke details
kind: docs
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [docs/PLAYTEST.md, tools/qa/playtest-doc.test.ts]
---
## Goal
Add a short Interrupting a run paragraph: SIGINT exits 130, SIGTERM 143, only our own vite process group and Chrome are stopped, no report.json is written when interrupted. Update the helpers.ts row (installSignalCleanup, groupStop, waitForVite) and the smoke row (5 s timeout on the privacy.html fetch, exact-origin match). Guard test checks 130/143 against run.ts. Run docs-reviewer.
