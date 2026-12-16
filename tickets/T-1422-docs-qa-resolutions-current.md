---
id: T-1422
title: docs/qa/resolutions.md describes the matrix as it is after T-1416, T-1417, T-1419
kind: docs
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [docs/qa/resolutions.md, tools/qa/resolutions-doc.test.ts]
---
## Goal
Three statements are stale:
1. It says the back canvas buffer "equals the Phaser buffer within 2 px". Since T-1417 the three buffer may be smaller once Phaser's pixel ratio is above `THREE_MAX_PIXEL_RATIO` (2), never larger. Say "at most".
2. It says the matrix measures "the first story screen after New game". Add that the matrix answers the start-over confirm (T-1416) and that the chapter opening card counts as the first screen (T-1419).
3. The cap note in failure 5 should say the cap is by design.
Fails first (resolutions-doc.test.ts): reads the doc, expects "at most" for the three buffer and a mention of `THREE_MAX_PIXEL_RATIO`. Docs describe only what exists; no host details.
