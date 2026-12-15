---
id: T-1093
title: Pin stringPath bead, end and steering edges
kind: task
chapter: none
parent: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/core/stringPath.test.ts]
---
## Goal
beadPositions(1) is [0.5]; 2.9 rounds down to 2 beads; a negative count gives []. isStringEnd is true at exactly 1 and false just below. steer = 5 moves exactly as far as steer = 1. A step with negative dtMs changes nothing. Acceptance (mutation check, source unchanged): deleting ~line 92 or the clamp at ~line 68 of src/core/stringPath.ts must turn the tests red. Test file only.
