---
id: T-1090
title: Pin dodge hintFor, bump limit and win-before-tired
kind: task
chapter: none
parent: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [src/core/dodge.test.ts]
---
## Goal
hintFor has no test. Pin its range message, the bump message, and that the star variant never gets the range message. Reaching maxHits bumps ends the attempt tired. If winning and getting tired happen in the same step, won wins. Edges: two circles that only touch do not overlap (<), and a player exactly on the ring counts as in range (<=). Acceptance (mutation check, source unchanged in the commit): testing tired before won at ~line 108, or changing <= to < at ~line 152 of src/core/dodge.ts, must turn the new tests red. Test file only.
