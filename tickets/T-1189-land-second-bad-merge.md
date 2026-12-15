---
id: T-1189
title: land.ts: handle a second bad merge in a batch
kind: fix
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [tools/ci/land.ts, tools/ci/land.test.ts]
---
## Goal
After reverting the first bad merge, a red recheck just exits 1 with no frozen file and no message naming what is still red. Bisect the remaining merges again up to a fixed limit, then write frozen with a clear line. Test first: a batch of 3 where #1 and #3 are red ends with both reverted and check=0, or with frozen written.
