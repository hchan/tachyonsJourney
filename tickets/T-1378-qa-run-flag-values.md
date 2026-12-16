---
id: T-1378
title: qa run: reject empty and repeated flag values
kind: code
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: [T-1369]
files: [tools/qa/run.ts, tools/qa/run.test.ts]
---
## Goal
Value flags in run.ts accept an empty string and only the first use is checked. Reject an empty value, a repeated value flag, and any --flag=value form (including --base=/x/) with exit 2 and a clear message. Add timeout: 20000 to the spawnSync calls in run.test.ts and assert signal is null.
