---
id: T-1139
title: QA smoke at the Pages base path
kind: task
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [tools/qa/run.ts, tools/qa/run.test.ts]
---
## Goal
Add a --base <path> flag to the QA runner. With it, the build runs with VITE_BASE=<path>, and the preview URL and Chrome navigation use it. The smoke suite checks (no pageerror, console.error, off-origin request or 404) then apply at that base, and it also fetches <base>privacy.html and expects 200. Export a small helper (for example pageUrlFor / buildEnv) and unit-test it with --base /tachyonsJourney/. Acceptance: the helper test fails before the change. Do not change default behaviour without the flag.
