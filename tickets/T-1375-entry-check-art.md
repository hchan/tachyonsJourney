---
id: T-1375
title: Symlink-safe entry check in art-import and art-provenance
kind: code
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: [T-1371]
files: [tools/ci/art-import.ts, tools/ci/art-provenance.ts]
---
## Goal
Same entry-check fix as T-1371 and T-1374: switch import.meta.filename === process.argv[1] to import.meta.main. Add a symlink-launch test in each script own test file if it fits, else report a T-new-* for the test. No GPU host details anywhere.
