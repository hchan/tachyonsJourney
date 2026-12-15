---
id: T-1270
title: glb-read.ts direct unit test
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [tools/ci/glb-read.test.ts]
---
## Goal
Use tools/ci/glb-fixtures.ts. Cover parseGlb errors (bad magic, truncated chunk, bad JSON, one GlbError path each), readFloats, countTriangles and imageSize for PNG and JPEG.
Tests only; no doc, copy or code edits. Show the test red first with a planted fixture. If a doc claim is false or a real bug shows, stop and report it as a T-new-* follow-up. Never push.
