---
id: T-1092
title: Pin fossilLayers judgeStack edges
kind: task
chapter: none
parent: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/core/fossilLayers.test.ts]
---
## Goal
The judgeStack test only checks misplaced.length > 0. Pin exact indices: swapping two neighbours gives [i, i+1]. Empty and single-fossil stacks are ordered and solved. An unknown id throws. Full mode is never dealt already solved (only gentle mode is tested now). Acceptance (mutation check, source unchanged): deleting picked.reverse() at ~line 143, or changing !== to === at ~line 129 of src/core/fossilLayers.ts, must turn the tests red. Test file only.
