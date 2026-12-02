---
id: T-0703
title: Guard test for the Yes/Tera/Terry motifs across ch01 and ch12
kind: task
status: ready
chapter: all
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/story/motifs.test.ts]
---
## Goal
Lock in the bookends so later edits cannot drop them:
- ch01 has a `girl-tachyon` line matching `/^Yes\b/`.
- ch12's reunion has a `tachyon` line matching `/^Yes\b/i`.
- The speaker `tera` appears nowhere before ch12 (she is only named there).
- The last `tera` line contains "Terry".
## Acceptance
- [ ] The test passes on master. Deleting ch12.reunion.19 makes it fail. `corepack pnpm gate` exits 0.
## Notes / DO NOT
Use loose regexes so T-0702's rewording still passes. Read data only and edit no chapters.
