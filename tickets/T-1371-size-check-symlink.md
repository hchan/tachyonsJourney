---
id: T-1371
title: size-check: launched through a symlink still runs
kind: code
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [tools/ci/size-check.ts, tools/ci/size-check.test.ts]
---
## Goal
The entry check import.meta.filename === process.argv[1] fails through a symlink, so it checks nothing and exits 0. Write the repro test first (symlink from ~/.scratch, empty dist, expect exit 2), confirm it fails, then switch to import.meta.main as prune, risk and tickets do.
