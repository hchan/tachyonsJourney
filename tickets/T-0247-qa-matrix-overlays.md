---
id: T-0247
title: QA matrix fails on overlays outside the canvas, small targets, mismatched buffers
kind: qa
status: draft
chapter: none
size: S
model: sonnet
depends: [T-0224, T-0241, T-0242, T-0243, T-0244, T-0245]
files: [tools/qa/suites/matrix.ts, docs/qa/resolutions.md]
---

## Goal
Extend the matrix suite: fail if an overlay straddles the canvas edge or leaves the viewport, if any hit target is under 44px, or if the three buffer differs from the Phaser buffer. Add 5120x2880. Re-run and update the report.

## Acceptance
- [ ] The suite passes on master after T-0241..T-0245; it fails on a deliberately misplaced overlay.
- [ ] Gate green.
