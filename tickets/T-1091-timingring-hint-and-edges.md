---
id: T-1091
title: Pin timingRing hintFor, taps after escape and the window edge
kind: task
chapter: none
parent: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/core/timingRing.test.ts]
---
## Goal
hintFor (early or late) has no test. A tap after escaped returns the same state. A tap exactly windowMs from the far point counts as on time. A negative tMs wraps to the right phase. Acceptance (mutation check, source unchanged in the commit): changing <= to < at ~line 51, or deleting the guard at ~line 60 of src/core/timingRing.ts, must turn the tests red. Test file only.
