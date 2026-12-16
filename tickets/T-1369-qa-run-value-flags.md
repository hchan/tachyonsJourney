---
id: T-1369
title: qa run: value flags with a missing value exit 2
kind: code
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [tools/qa/run.ts, tools/qa/run.test.ts]
---
## Goal
flag() returns whatever follows, so "qa smoke --out --local" writes into ./--local; a trailing --base or --chrome is dropped; --base=/x/ is ignored. Apply the --dist missing-value check to every value flag. Scope (you decide): only missing values, not unknown flags. Tests via spawnSync fail first: --out --local, a trailing --base and --chrome --local each exit 2 with a message before any build.
