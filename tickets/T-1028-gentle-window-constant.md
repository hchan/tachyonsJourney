---
id: T-1028
title: Gentle timing test uses GENTLE_MIN_WINDOW_MS
kind: test
chapter: none
parent: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/core/timingRing.test.ts]
---
## Goal
Line ~64 expects windowMs toBe(300); use GENTLE_MIN_WINDOW_MS. Keep the line ~57 pin of the constant to 300.

Test-only: change no game code. Verify first that the gap still exists on master; if it does not, make no commit and report that.
