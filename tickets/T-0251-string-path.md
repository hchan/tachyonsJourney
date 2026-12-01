---
id: T-0251
title: String path glide (pure)
kind: feature
status: ready
chapter: none
size: S
model: sonnet
depends: []
files: [src/core/stringPath.ts, src/core/stringPath.test.ts]
---

## Goal
Time-based glide along the string for ch12. Steering moves Tachyon up/down; drifting off the string only slows him. Bead positions spread evenly along the path. No fail state.

## Acceptance
- [ ] With no input the end is still reached within a set time.
- [ ] Bead spacing even; no fail state exists. Gate green.
