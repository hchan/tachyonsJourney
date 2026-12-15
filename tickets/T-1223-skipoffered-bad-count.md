---
id: T-1223
title: skipOffered: a broken attempt count still offers the skip
kind: code
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [src/core/contracts.ts, src/core/contracts.test.ts]
---
## Goal
skipOffered(NaN) returns false, so a corrupt attempt counter never offers a skip, against the no-game-over rule. Make non-finite or negative counts fail safe: NaN, Infinity and -1 offer the skip (kind default, safe for a child). Keep 0,1,2 behaviour; pin 1.5 as rounding up to the next whole attempt. Red first for NaN and Infinity.
