---
id: T-0247
title: QA matrix fails on overlays outside the canvas, small targets, mismatched buffers
kind: qa
status: ready
chapter: none
size: S
model: sonnet
depends: [T-0224, T-0241, T-0242, T-0243, T-0244, T-0245]
files: [tools/qa/resolutions.ts, tools/qa/suites/matrix.ts, tools/qa/resolutions.test.ts, docs/qa/resolutions.md]
---

## Goal
Extend the matrix suite with what is still missing: add the 5120x2880 size, fail if the three.js buffer differs from the Phaser buffer, and fail if anything leaves the viewport. Re-run and update the report.

## Acceptance
- [ ] The suite passes on master after T-0241..T-0245; it fails on a deliberately misplaced overlay.
- [ ] Gate green.

## Audit note (2026-12-01)
Trimmed to what is missing: the 5120x2880 size, three.js buffer equals Phaser buffer, nothing leaves the viewport. The rest landed with T-0241..T-0245. All depends are done.
