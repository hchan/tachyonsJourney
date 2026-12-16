---
id: T-1374
title: Symlink-safe entry check in glb-budget and asset-manifest
kind: code
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: [T-1371]
files: [tools/ci/glb-budget.ts, tools/ci/asset-manifest.ts]
---
## Goal
Same import.meta.filename === process.argv[1] entry check as size-check (T-1371). Switch to import.meta.main in both; add or extend a symlink-launch test in each script own test file (tools/ci/*.test.ts) if it fits in the file budget, else report a T-new-* for the test.
