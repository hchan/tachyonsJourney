---
id: T-1085
title: safeStorage: progress saved in real storage is invisible after a mid-session failure
kind: task
chapter: none
parent: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/core/safeStorage.ts, src/core/safeStorage.test.ts]
---
## Goal
T-1076 tests show that once real storage throws mid-session, safeStorage switches to an empty memory store: values written earlier to real storage are no longer readable (getItem returns null), and later writes never reach real storage. A full-quota setItem failure hides earlier saves the same way. Copying writes into memory only covers values written this session. Options to weigh: mirror writes into memory; cache reads; copy the real values into memory before dropping real storage; or keep writing to real storage after a failed read. Decide, and pin it with tests.

Owner said "you decide" (2026-12-15). Decision: mirror every successful real write into the memory store, so earlier saves stay readable after a failure; never block play.
